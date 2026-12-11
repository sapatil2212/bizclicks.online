/**
 * Doctor leaves (Staff & Doctors page).
 *
 *   create   blocks the doctor's dates, cancels the appointments booked on
 *            them and tells each patient on WhatsApp.
 *   update   moves the dates: newly covered days are cancelled, days no
 *            longer covered are reinstated.
 *   cancel   puts every appointment that can go back at its original time,
 *            opens the dates again and tells those patients.
 *   resend   retries the messages that did not go out.
 *
 * Every affected appointment has a DoctorLeaveAppointment row recording what
 * happened to it and whether the patient was told, so the admin can see
 * exactly who still needs a phone call.
 *
 * The database work is done before the request returns. Messages go out in
 * the background, one claimed row at a time, so a retry or a second process
 * never sends twice; the page polls the leave while any are pending.
 */

import { z } from 'zod';

import type { Prisma } from '@prisma/client';

import { invalidateClinicCacheForTenant } from '@/lib/healthcare/clinic-cache';
import {
  eachDate,
  isDate,
  leaveDatesProblem,
  leavePhase,
  LEAVE_KINDS,
  listBlockedDates,
  otherwiseBlocked,
  reinstateBlocker,
  removeProfileDate,
  RETRYABLE,
  setLeaveDates,
  type LeaveOutcome,
  type NoticeState,
} from '@/lib/healthcare/doctor-leave';

import { ConflictError, getLogger, NotFoundError, tenantDb, ValidationError, type AuthContext, type TenantDb } from '../kernel';
import { publicSiteUrl } from '../site-origin';
import { appointmentsChanged } from './appointment-board.service';
import { appointmentInstant, isPublicOrigin } from './appointment-lifecycle';
import { appointmentValues, deliverAppointmentMessage, type DeliverResult } from './appointment-notify';
import { AppointmentService, CLINIC_TIME_ZONE } from './appointment.service';
import { todayIn } from './availability';
import { bookingRef, doctorTitle, notifyTenant, pretty, prettyTime } from './booking-notify';
import { bookingSlugFor } from './booking-slug';
import { assertCanManageDoctorLogins as assertAdmin } from './doctor-login.service';

const log = getLogger('doctor-leave');

/** Messages sent side by side; Meta throttles bursts, and patients are few. */
const SEND_CONCURRENCY = 3;
/** A row left "pending" this long belongs to a process that died. */
const STALE_PENDING_MS = 3 * 60_000;
const TX = { timeout: 60_000, maxWait: 10_000 } as const;

// ── input ────────────────────────────────────────────────────────────

const date = z.string().refine(isDate, 'Use a date like 2026-12-31.');

export const leaveRangeSchema = z.object({ startDate: date, endDate: date });
export const createLeaveSchema = leaveRangeSchema.extend({
  kind: z.enum(LEAVE_KINDS).default('emergency'),
  reason: z.string().trim().max(200).nullish(),
  /** Tell the booked patients on WhatsApp. */
  notify: z.boolean().default(true),
});
export const updateLeaveSchema = leaveRangeSchema.extend({
  reason: z.string().trim().max(200).nullish(),
  notify: z.boolean().default(true),
});
export const cancelLeaveSchema = z.object({ notify: z.boolean().default(true) });
export const releaseDateSchema = z.object({ date, notify: z.boolean().default(true) });

// ── dependencies (replaced in tests) ─────────────────────────────────

export interface LeaveDeps {
  now: () => Date;
  deliver: typeof deliverAppointmentMessage;
  /** Runs the message job after the response; tests await it instead. */
  background: (job: () => Promise<unknown>) => void;
}

const defaultDeps: LeaveDeps = {
  now: () => new Date(),
  deliver: deliverAppointmentMessage,
  background: (job) => {
    void job().catch((error: unknown) => log.error('leave messages failed', { err: error }));
  },
};

// ── helpers ──────────────────────────────────────────────────────────

const dayOf = (d: Date) => d.toISOString().slice(0, 10);
const asDay = (d: string) => new Date(`${d}T00:00:00.000Z`);

async function loadDoctor(db: TenantDb, doctorId: string) {
  const doctor = await db.doctor.findFirst({
    where: { id: doctorId },
    select: { id: true, doctorName: true, clinicId: true, dateExceptions: true, clinic: { select: { clinicName: true, dateExceptions: true } } },
  });
  if (!doctor) throw new NotFoundError('Doctor');
  return doctor;
}
type DoctorRow = Awaited<ReturnType<typeof loadDoctor>>;

async function loadLeave(db: TenantDb, leaveId: string) {
  const leave = await db.doctorLeave.findFirst({ where: { id: leaveId } });
  if (!leave) throw new NotFoundError('Leave');
  return leave;
}
type LeaveRow = Awaited<ReturnType<typeof loadLeave>>;

/** Booked, not yet seen: the appointments a leave on these dates cancels. */
function affectedWhere(doctorId: string, dates: readonly string[]): Prisma.AppointmentWhereInput {
  return {
    doctorId,
    status: 'scheduled',
    appointmentDate: { in: dates.map(asDay) },
    // Someone already in the consultation room is being seen, not cancelled.
    OR: [{ consultation: { is: null } }, { consultation: { is: { status: { not: 'in_progress' } } } }],
  };
}

const appointmentSelect = {
  id: true,
  contactId: true,
  clinicId: true,
  appointmentDate: true,
  appointmentTime: true,
  status: true,
  patientName: true,
  remindersSent: true,
  contact: { select: { name: true, phone: true } },
  doctor: { select: { doctorName: true, specialization: true } },
  detail: { select: { appointmentRef: true, patientPhone: true, whatsappConsent: true, department: { select: { name: true } } } },
} satisfies Prisma.AppointmentSelect;
type ApptRow = Prisma.AppointmentGetPayload<{ select: typeof appointmentSelect }>;

const phoneOf = (a: ApptRow) => a.detail?.patientPhone || a.contact?.phone || null;
/** Same rule as the appointments board: legacy rows (no detail) came from WhatsApp. */
const consents = (a: ApptRow) => !a.detail || a.detail.whatsappConsent;
const canMessage = (a: ApptRow) => Boolean(phoneOf(a) && consents(a));
const patientOf = (a: ApptRow) => a.patientName || a.contact?.name || 'Patient';
const refOf = (a: ApptRow) => a.detail?.appointmentRef ?? bookingRef(a.id);

async function assertNoOverlap(db: TenantDb, doctorId: string, range: z.infer<typeof leaveRangeSchema>, exceptId?: string): Promise<void> {
  const clash = await db.doctorLeave.findFirst({
    where: {
      doctorId,
      status: 'active',
      startDate: { lte: asDay(range.endDate) },
      endDate: { gte: asDay(range.startDate) },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { startDate: true, endDate: true },
  });
  if (!clash) return;
  const span = dayOf(clash.startDate) === dayOf(clash.endDate) ? pretty(clash.startDate) : `${pretty(clash.startDate)} to ${pretty(clash.endDate)}`;
  throw new ConflictError(`This doctor is already on leave on ${span}. Change that leave instead.`);
}

/**
 * Cancels what is booked on these dates and records it against the leave.
 * Idempotent: an appointment already recorded and cancelled is left alone.
 */
async function cancelBooked(tx: TenantDb, leave: { id: string; doctorId: string; notify: boolean }, dates: readonly string[]): Promise<string[]> {
  if (!dates.length) return [];
  const rows = await tx.appointment.findMany({ where: affectedWhere(leave.doctorId, dates), select: { id: true } });
  const ids = rows.map((r) => r.id);
  if (!ids.length) return [];
  await tx.appointment.updateMany({ where: { id: { in: ids }, status: 'scheduled' }, data: { status: 'cancelled' } });
  const notice: NoticeState = leave.notify ? 'pending' : 'off';
  // Back on this leave after being released by an earlier date change.
  await tx.doctorLeaveAppointment.updateMany({
    where: { leaveId: leave.id, appointmentId: { in: ids } },
    data: { outcome: 'cancelled', leaveNotice: notice, leaveError: null, leaveNoticeAt: null, restoreNotice: 'none', restoreError: null, restoreNoticeAt: null },
  });
  await tx.doctorLeaveAppointment.createMany({
    data: ids.map((appointmentId) => ({ leaveId: leave.id, appointmentId, outcome: 'cancelled', leaveNotice: notice })) as never,
    skipDuplicates: true,
  });
  return ids;
}

async function saveExceptions(tx: TenantDb, doctorId: string, change: (current: unknown) => unknown): Promise<void> {
  // Read here, not earlier, so a profile save in between is not lost.
  const row = await tx.doctor.findFirst({ where: { id: doctorId }, select: { dateExceptions: true } });
  await tx.doctor.updateMany({ where: { id: doctorId }, data: { dateExceptions: change(row?.dateExceptions) as Prisma.InputJsonValue } });
}

/**
 * Puts the leave's cancelled appointments on these dates back at their
 * original time. Runs while the dates are still blocked, so nobody can book
 * into a slot that is about to be given back.
 */
async function reinstateDates(db: TenantDb, leave: LeaveRow, doctor: DoctorRow, dates: readonly string[], notify: boolean, now: Date): Promise<Partial<Record<LeaveOutcome, number>>> {
  const tally: Partial<Record<LeaveOutcome, number>> = {};
  if (!dates.length) return tally;
  const rows = await db.doctorLeaveAppointment.findMany({
    where: { leaveId: leave.id, outcome: 'cancelled', appointment: { appointmentDate: { in: dates.map(asDay) } } },
    select: { id: true, leaveNotice: true, appointment: { select: appointmentSelect } },
    orderBy: [{ appointment: { appointmentDate: 'asc' } }, { appointment: { appointmentTime: 'asc' } }],
  });
  const blockedDates = otherwiseBlocked(doctor.dateExceptions, doctor.clinic.dateExceptions, leave.id);
  const service = AppointmentService.create(db);
  const today = asDay(todayIn(CLINIC_TIME_ZONE, now));

  for (const row of rows) {
    const a = row.appointment;
    let outcome: LeaveOutcome;
    try {
      const laterBookings = await db.appointment.findMany({
        where: { clinicId: a.clinicId, contactId: a.contactId, id: { not: a.id }, status: 'scheduled', appointmentDate: { gte: today }, createdAt: { gt: leave.createdAt } },
        select: { patientName: true },
      });
      const blocker = reinstateBlocker({
        status: a.status,
        at: appointmentInstant(a.appointmentDate, a.appointmentTime),
        now,
        date: dayOf(a.appointmentDate),
        blockedDates,
        patientName: a.patientName,
        laterBookings,
      });
      if (blocker) outcome = blocker;
      else {
        await service.reinstate(a.id);
        outcome = 'reinstated';
        // Markers from the cancellation must not stop a later closure notice.
        const sent = a.remindersSent && typeof a.remindersSent === 'object' && !Array.isArray(a.remindersSent) ? { ...(a.remindersSent as Record<string, unknown>) } : null;
        if (sent && 'closureNotified' in sent) {
          delete sent.closureNotified;
          delete sent.closureReason;
          await db.appointment.updateMany({ where: { id: a.id }, data: { remindersSent: sent as Prisma.InputJsonObject } });
        }
      }
    } catch (error) {
      if (!(error instanceof ConflictError)) log.warn('could not reinstate appointment', { appointmentId: a.id, err: error });
      outcome = 'slot_taken';
    }
    tally[outcome] = (tally[outcome] ?? 0) + 1;
    // A patient who was never told about the leave does not need "it's back on" either.
    const untold = row.leaveNotice === 'pending';
    await db.doctorLeaveAppointment.updateMany({
      where: { id: row.id },
      data: {
        outcome,
        ...(untold ? { leaveNotice: 'off' } : {}),
        restoreNotice: outcome === 'reinstated' ? (notify && !untold ? 'pending' : 'off') : 'none',
      },
    });
  }
  return tally;
}

function changed(tenantId: string, kind: string) {
  invalidateClinicCacheForTenant(tenantId);
  appointmentsChanged(tenantId, { kind });
}

// ── messages ─────────────────────────────────────────────────────────

type Phase = 'leave' | 'restore';

function messageText(phase: Phase, a: ApptRow, clinicName: string, link: string): string {
  const name = a.patientName || a.contact?.name || 'there';
  const doctor = doctorTitle(a.doctor?.doctorName);
  if (phase === 'leave') {
    return [
      `⚠️ *Appointment cancelled — ${clinicName}*`,
      '',
      `Hello ${name}, we are sorry: ${doctor} is unavailable on ${pretty(a.appointmentDate)}, so your appointment at ${prettyTime(a.appointmentTime)} has been cancelled.`,
      `🆔 ${refOf(a)}`,
      '',
      link ? `Choose a new time here: ${link}\nOr reply to this message and we will help you find another date or doctor.` : 'Reply to this message and we will help you find another date or doctor.',
    ].join('\n');
  }
  const token = (a.remindersSent as { token?: unknown } | null)?.token;
  return [
    `✅ *Appointment reinstated — ${clinicName}*`,
    '',
    `Hello ${name}, ${doctor} is available again and your appointment is back on at the original time.`,
    `📅 ${pretty(a.appointmentDate)} · ${prettyTime(a.appointmentTime)}`,
    ...(typeof token === 'number' ? [`🎟️ Clinic Queue No: *${token}*`] : []),
    `🆔 ${refOf(a)}`,
    '',
    'You do not need to book again. Reply here if you can no longer come.',
  ].join('\n');
}

const noticeOf = (r: DeliverResult): NoticeState =>
  r.status === 'sent' ? 'sent' : r.status === 'blocked_no_template' ? 'no_template' : r.status === 'skipped_no_consent' ? 'no_consent' : 'failed';

const running = new Set<string>();
const rerun = new Set<string>();

/**
 * Sends every pending message of one phase. Each row is claimed by bumping
 * its attempt counter, so two runs never send the same message; the counter
 * is also part of the delivery key, so a retry is a new delivery.
 */
export async function deliverLeaveMessages(tenantId: string, leaveId: string, phase: Phase, deps: LeaveDeps = defaultDeps): Promise<{ sent: number; failed: number }> {
  const key = `${leaveId}:${phase}`;
  const total = { sent: 0, failed: 0 };
  if (running.has(key)) {
    // Rows queued while a run is busy are picked up right after it.
    rerun.add(key);
    return total;
  }
  running.add(key);
  try {
    do {
      rerun.delete(key);
      const tally = await sendPending(tenantId, leaveId, phase, deps);
      total.sent += tally.sent;
      total.failed += tally.failed;
    } while (rerun.has(key));
    return total;
  } finally {
    running.delete(key);
    rerun.delete(key);
  }
}

async function sendPending(tenantId: string, leaveId: string, phase: Phase, deps: LeaveDeps): Promise<{ sent: number; failed: number }> {
  const db = tenantDb(tenantId);
  const tally = { sent: 0, failed: 0 };
  const leave = await loadLeave(db, leaveId);
  if (phase === 'leave' && leave.status === 'active') {
    // A booking that was mid-flight when the leave was saved.
    const late = await cancelBooked(db, leave, eachDate(dayOf(leave.startDate), dayOf(leave.endDate)));
    if (late.length) changed(tenantId, 'doctor_leave');
  }
  const doctor = await loadDoctor(db, leave.doctorId);
  const clinicName = doctor.clinic.clinicName;
  const site = publicSiteUrl();
  const link = isPublicOrigin(site) ? `${site}/book/${await bookingSlugFor(leave.clinicId)}` : '';
  const pending = await db.doctorLeaveAppointment.findMany({
    where: phase === 'leave' ? { leaveId, outcome: 'cancelled', leaveNotice: 'pending' } : { leaveId, outcome: 'reinstated', restoreNotice: 'pending' },
    select: { id: true, leaveAttempts: true, restoreAttempts: true, appointment: { select: appointmentSelect } },
    orderBy: [{ appointment: { appointmentDate: 'asc' } }, { appointment: { appointmentTime: 'asc' } }],
  });

  const sendOne = async (row: (typeof pending)[number]) => {
    const attempts = phase === 'leave' ? row.leaveAttempts : row.restoreAttempts;
    const claimed = await db.doctorLeaveAppointment.updateMany({
      where: phase === 'leave' ? { id: row.id, leaveNotice: 'pending', leaveAttempts: attempts } : { id: row.id, restoreNotice: 'pending', restoreAttempts: attempts },
      data: phase === 'leave' ? { leaveAttempts: attempts + 1 } : { restoreAttempts: attempts + 1 },
    });
    if (!claimed.count) return;

    const a = row.appointment;
    let state: NoticeState;
    let error: string | null = null;
    try {
      const res = await deps.deliver({
        tenantId,
        appointmentId: a.id,
        contactId: a.contactId,
        phone: phoneOf(a),
        consent: consents(a),
        event: phase === 'leave' ? 'doctor_leave' : 'leave_reinstated',
        eventKey: `${phase === 'leave' ? 'leave' : 'leave_undo'}@${leaveId}#${attempts + 1}`,
        text: messageText(phase, a, clinicName, link),
        values: appointmentValues({
          patientName: a.patientName,
          contactName: a.contact?.name,
          businessName: clinicName,
          date: dayOf(a.appointmentDate),
          time: a.appointmentTime,
          doctorName: a.doctor?.doctorName ?? doctor.doctorName,
          department: a.detail?.department?.name ?? a.doctor?.specialization,
          ref: refOf(a),
        }),
      });
      state = noticeOf(res);
      if (state === 'failed') error = res.error || 'WhatsApp did not accept the message.';
      if (state === 'no_template') error = 'The patient has not messaged in the last 24 hours and no template is approved yet.';
      if (state === 'no_consent') error = phoneOf(a) ? 'The patient did not agree to WhatsApp messages.' : 'No phone number.';
    } catch (e) {
      log.warn('leave message failed', { leaveId, appointmentId: a.id, err: e });
      state = 'failed';
      error = e instanceof Error ? e.message : 'Unknown error';
    }
    if (state === 'sent') tally.sent += 1;
    else tally.failed += 1;
    const at = deps.now();
    const err = error?.slice(0, 500) ?? null;
    await db.doctorLeaveAppointment.updateMany({
      where: { id: row.id },
      data: phase === 'leave' ? { leaveNotice: state, leaveError: err, leaveNoticeAt: at } : { restoreNotice: state, restoreError: err, restoreNoticeAt: at },
    });
  };

  const queue = [...pending];
  await Promise.all(
    Array.from({ length: Math.min(SEND_CONCURRENCY, queue.length) }, async () => {
      for (let row = queue.shift(); row; row = queue.shift()) await sendOne(row);
    }),
  );

  if (pending.length) {
    notifyTenant(tenantId, {
      type: 'booking',
      title: `${doctorTitle(doctor.doctorName)}: ${phase === 'leave' ? 'leave' : 'reinstatement'} messages sent`,
      body: `${tally.sent} patient${tally.sent === 1 ? '' : 's'} notified on WhatsApp${tally.failed ? `, ${tally.failed} could not be reached` : ''}.`,
      href: '/healthcare/staff',
    });
    log.info('leave messages', { leaveId, phase, ...tally });
  }
  return tally;
}

// ── reading ──────────────────────────────────────────────────────────

const leaveInclude = {
  appointments: {
    select: { id: true, outcome: true, leaveNotice: true, leaveError: true, restoreNotice: true, restoreError: true, appointment: { select: appointmentSelect } },
  },
} satisfies Prisma.DoctorLeaveInclude;
type LeaveWithRows = Prisma.DoctorLeaveGetPayload<{ include: typeof leaveInclude }>;

const isRetryable = (state: string) => (RETRYABLE as readonly string[]).includes(state);

export function toLeaveDto(leave: LeaveWithRows, today: string) {
  const startDate = dayOf(leave.startDate);
  const endDate = dayOf(leave.endDate);
  const rows = leave.appointments;
  const count = (f: (r: LeaveWithRows['appointments'][number]) => boolean) => rows.filter(f).length;
  return {
    id: leave.id,
    doctorId: leave.doctorId,
    kind: leave.kind,
    startDate,
    endDate,
    days: eachDate(startDate, endDate).length,
    reason: leave.reason,
    status: leave.status,
    phase: leavePhase({ status: leave.status, startDate, endDate }, today),
    createdAt: leave.createdAt.toISOString(),
    cancelledAt: leave.cancelledAt?.toISOString() ?? null,
    counts: {
      affected: rows.length,
      told: count((r) => r.leaveNotice === 'sent'),
      untold: count((r) => r.outcome === 'cancelled' && ['failed', 'no_template', 'no_consent'].includes(r.leaveNotice)),
      reinstated: count((r) => r.outcome === 'reinstated'),
      notReinstated: count((r) => !['cancelled', 'reinstated'].includes(r.outcome)),
      toldBack: count((r) => r.restoreNotice === 'sent'),
      pending: count((r) => (r.outcome === 'cancelled' && r.leaveNotice === 'pending') || (r.outcome === 'reinstated' && r.restoreNotice === 'pending')),
      retryable: count((r) => (r.outcome === 'cancelled' && isRetryable(r.leaveNotice)) || (r.outcome === 'reinstated' && isRetryable(r.restoreNotice))),
    },
    appointments: rows
      .map((r) => ({
        id: r.id,
        appointmentId: r.appointment.id,
        ref: refOf(r.appointment),
        patient: patientOf(r.appointment),
        phone: phoneOf(r.appointment),
        date: dayOf(r.appointment.appointmentDate),
        time: r.appointment.appointmentTime,
        outcome: r.outcome,
        leaveNotice: r.leaveNotice,
        leaveError: r.leaveError,
        restoreNotice: r.restoreNotice,
        restoreError: r.restoreError,
      }))
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
  };
}
export type LeaveDto = ReturnType<typeof toLeaveDto>;

async function leaveDto(db: TenantDb, leaveId: string, now: Date): Promise<LeaveDto> {
  const leave = await db.doctorLeave.findFirst({ where: { id: leaveId }, include: leaveInclude });
  if (!leave) throw new NotFoundError('Leave');
  return toLeaveDto(leave as unknown as LeaveWithRows, todayIn(CLINIC_TIME_ZONE, now));
}

export async function getLeave(db: TenantDb, ctx: AuthContext, leaveId: string, deps: LeaveDeps = defaultDeps) {
  assertAdmin(ctx);
  return leaveDto(db, leaveId, deps.now());
}

/** A doctor's leaves, plus the off-days typed on their profile (which have no leave record). */
export async function listLeaves(db: TenantDb, ctx: AuthContext, doctorId: string, deps: LeaveDeps = defaultDeps) {
  assertAdmin(ctx);
  const doctor = await loadDoctor(db, doctorId);
  const today = todayIn(CLINIC_TIME_ZONE, deps.now());
  const leaves = await db.doctorLeave.findMany({ where: { doctorId }, include: leaveInclude, orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }], take: 30 });
  return {
    today,
    leaves: (leaves as unknown as LeaveWithRows[]).map((l) => toLeaveDto(l, today)),
    profileDates: listBlockedDates(doctor.dateExceptions)
      .filter((d) => !d.leaveId && d.date >= today)
      .map((d) => ({ date: d.date, reason: d.reason })),
  };
}

/** Who a leave on these dates would affect, before anything is changed. */
export async function previewLeave(db: TenantDb, ctx: AuthContext, doctorId: string, range: z.infer<typeof leaveRangeSchema>, deps: LeaveDeps = defaultDeps) {
  assertAdmin(ctx);
  const doctor = await loadDoctor(db, doctorId);
  const problem = leaveDatesProblem({ ...range, today: todayIn(CLINIC_TIME_ZONE, deps.now()), currentStart: range.startDate });
  if (problem) throw new ValidationError(problem);
  const rows = await db.appointment.findMany({
    where: affectedWhere(doctor.id, eachDate(range.startDate, range.endDate)),
    select: appointmentSelect,
    orderBy: [{ appointmentDate: 'asc' }, { appointmentTime: 'asc' }],
    take: 500,
  });
  return {
    total: rows.length,
    messageable: rows.filter(canMessage).length,
    appointments: rows.map((a) => ({ id: a.id, patient: patientOf(a), phone: phoneOf(a), date: dayOf(a.appointmentDate), time: a.appointmentTime, canMessage: canMessage(a) })),
  };
}

// ── changing ─────────────────────────────────────────────────────────

export async function createLeave(db: TenantDb, ctx: AuthContext, doctorId: string, body: z.infer<typeof createLeaveSchema>, deps: LeaveDeps = defaultDeps): Promise<LeaveDto> {
  assertAdmin(ctx);
  const now = deps.now();
  const doctor = await loadDoctor(db, doctorId);
  const problem = leaveDatesProblem({ ...body, today: todayIn(CLINIC_TIME_ZONE, now) });
  if (problem) throw new ValidationError(problem, { details: { field: 'startDate' } });
  await assertNoOverlap(db, doctorId, body);
  const dates = eachDate(body.startDate, body.endDate);

  const leaveId = await db.$transaction(async (raw) => {
    const tx = raw as unknown as TenantDb;
    const leave = await tx.doctorLeave.create({
      data: {
        clinicId: doctor.clinicId,
        doctorId,
        kind: body.kind,
        startDate: asDay(body.startDate),
        endDate: asDay(body.endDate),
        reason: body.reason || null,
        notify: body.notify,
        createdBy: ctx.userId,
      } as never,
      select: { id: true },
    });
    await saveExceptions(tx, doctorId, (current) => setLeaveDates(current, leave.id, dates));
    await cancelBooked(tx, { id: leave.id, doctorId, notify: body.notify }, dates);
    return leave.id;
  }, TX);

  changed(ctx.tenantId, 'doctor_leave');
  log.info('doctor leave created', { leaveId, doctorId, days: dates.length, by: ctx.userId });
  deps.background(() => deliverLeaveMessages(ctx.tenantId, leaveId, 'leave', deps));
  return leaveDto(db, leaveId, now);
}

export async function updateLeave(db: TenantDb, ctx: AuthContext, leaveId: string, body: z.infer<typeof updateLeaveSchema>, deps: LeaveDeps = defaultDeps): Promise<LeaveDto> {
  assertAdmin(ctx);
  const now = deps.now();
  const today = todayIn(CLINIC_TIME_ZONE, now);
  const leave = await loadLeave(db, leaveId);
  const before = { startDate: dayOf(leave.startDate), endDate: dayOf(leave.endDate) };
  if (leave.status !== 'active') throw new ConflictError('This leave was cancelled. Add a new one instead.');
  if (before.endDate < today) throw new ConflictError('This leave is over, so it can no longer be changed.');
  const problem = leaveDatesProblem({ ...body, today, currentStart: before.startDate });
  if (problem) throw new ValidationError(problem, { details: { field: 'startDate' } });
  await assertNoOverlap(db, leave.doctorId, body, leaveId);

  const doctor = await loadDoctor(db, leave.doctorId);
  const oldDates = eachDate(before.startDate, before.endDate);
  const newDates = eachDate(body.startDate, body.endDate);
  const released = oldDates.filter((d) => !newDates.includes(d) && d >= today);
  const added = newDates.filter((d) => !oldDates.includes(d));

  // Give released days back first, while they are still closed to new bookings.
  await reinstateDates(db, leave, doctor, released, body.notify, now);
  await db.$transaction(async (raw) => {
    const tx = raw as unknown as TenantDb;
    const claimed = await tx.doctorLeave.updateMany({
      where: { id: leaveId, status: 'active' },
      data: { startDate: asDay(body.startDate), endDate: asDay(body.endDate), reason: body.reason || null, notify: body.notify },
    });
    if (!claimed.count) throw new ConflictError('This leave was cancelled a moment ago.');
    await saveExceptions(tx, leave.doctorId, (current) => setLeaveDates(current, leaveId, newDates));
    await cancelBooked(tx, { id: leaveId, doctorId: leave.doctorId, notify: body.notify }, added);
  }, TX);

  changed(ctx.tenantId, 'doctor_leave');
  log.info('doctor leave changed', { leaveId, added: added.length, released: released.length, by: ctx.userId });
  deps.background(async () => {
    await deliverLeaveMessages(ctx.tenantId, leaveId, 'leave', deps);
    await deliverLeaveMessages(ctx.tenantId, leaveId, 'restore', deps);
  });
  return leaveDto(db, leaveId, now);
}

export async function cancelLeave(db: TenantDb, ctx: AuthContext, leaveId: string, body: z.infer<typeof cancelLeaveSchema>, deps: LeaveDeps = defaultDeps): Promise<LeaveDto> {
  assertAdmin(ctx);
  const now = deps.now();
  const leave = await loadLeave(db, leaveId);
  if (leave.status !== 'active') throw new ConflictError('This leave is already cancelled.');
  if (dayOf(leave.endDate) < todayIn(CLINIC_TIME_ZONE, now)) throw new ConflictError('This leave is over, so there is nothing to reinstate.');
  // Claimed first: two clicks must not reinstate and message everyone twice.
  const claimed = await db.doctorLeave.updateMany({ where: { id: leaveId, status: 'active' }, data: { status: 'cancelled', cancelledAt: now, cancelledBy: ctx.userId } });
  if (!claimed.count) throw new ConflictError('This leave is already cancelled.');

  try {
    const doctor = await loadDoctor(db, leave.doctorId);
    const tally = await reinstateDates(db, leave, doctor, eachDate(dayOf(leave.startDate), dayOf(leave.endDate)), body.notify, now);
    log.info('doctor leave cancelled', { leaveId, ...tally, by: ctx.userId });
  } finally {
    // Whatever happened above, the doctor is no longer on leave.
    await saveExceptions(db, leave.doctorId, (current) => setLeaveDates(current, leaveId, []));
    changed(ctx.tenantId, 'doctor_leave_cancelled');
  }
  deps.background(() => deliverLeaveMessages(ctx.tenantId, leaveId, 'restore', deps));
  return leaveDto(db, leaveId, now);
}

/**
 * Cancels an off-day that was typed on the doctor's profile. Those dates have
 * no leave record, so one is made from the appointments the closure notice
 * cancelled, then cancelled the normal way.
 */
export async function releaseProfileDate(db: TenantDb, ctx: AuthContext, doctorId: string, body: z.infer<typeof releaseDateSchema>, deps: LeaveDeps = defaultDeps): Promise<LeaveDto> {
  assertAdmin(ctx);
  const now = deps.now();
  const doctor = await loadDoctor(db, doctorId);
  if (body.date < todayIn(CLINIC_TIME_ZONE, now)) throw new ConflictError('That day is over, so there is nothing to reinstate.');
  const entry = listBlockedDates(doctor.dateExceptions).find((d) => d.date === body.date && !d.leaveId);
  if (!entry) throw new NotFoundError('Leave date');

  const cancelled = await db.appointment.findMany({ where: { doctorId, status: 'cancelled', appointmentDate: asDay(body.date) }, select: { id: true, remindersSent: true, updatedAt: true } });
  const byClosure = cancelled.filter((a) => Boolean((a.remindersSent as Record<string, unknown> | null)?.closureNotified));
  const since = byClosure.reduce((min, a) => (a.updatedAt < min ? a.updatedAt : min), now);

  const leaveId = await db.$transaction(async (raw) => {
    const tx = raw as unknown as TenantDb;
    const leave = await tx.doctorLeave.create({
      data: {
        clinicId: doctor.clinicId,
        doctorId,
        kind: 'planned',
        startDate: asDay(body.date),
        endDate: asDay(body.date),
        reason: entry.reason.slice(0, 200),
        notify: true,
        createdBy: ctx.userId,
        // When the patients were told, so a booking they made since counts as a rebooking.
        createdAt: since,
      } as never,
      select: { id: true },
    });
    if (byClosure.length) {
      await tx.doctorLeaveAppointment.createMany({ data: byClosure.map((a) => ({ leaveId: leave.id, appointmentId: a.id, outcome: 'cancelled', leaveNotice: 'sent' })) as never });
    }
    // The date now belongs to this leave, which is cancelled next.
    await saveExceptions(tx, doctorId, (current) => setLeaveDates(removeProfileDate(current, body.date), leave.id, [body.date]));
    return leave.id;
  }, TX);
  return cancelLeave(db, ctx, leaveId, { notify: body.notify }, deps);
}

/** Queues the messages that failed (or were lost to a restart) and sends them again. */
export async function resendLeaveMessages(db: TenantDb, ctx: AuthContext, leaveId: string, deps: LeaveDeps = defaultDeps): Promise<LeaveDto & { queued: number }> {
  assertAdmin(ctx);
  const now = deps.now();
  await loadLeave(db, leaveId);
  const stale = new Date(now.getTime() - STALE_PENDING_MS);
  const retry = [...RETRYABLE];
  const leaveRows = await db.doctorLeaveAppointment.updateMany({
    where: { leaveId, outcome: 'cancelled', OR: [{ leaveNotice: { in: retry } }, { leaveNotice: 'pending', updatedAt: { lt: stale } }] },
    data: { leaveNotice: 'pending', leaveError: null },
  });
  const restoreRows = await db.doctorLeaveAppointment.updateMany({
    where: { leaveId, outcome: 'reinstated', OR: [{ restoreNotice: { in: retry } }, { restoreNotice: 'pending', updatedAt: { lt: stale } }] },
    data: { restoreNotice: 'pending', restoreError: null },
  });
  const queued = leaveRows.count + restoreRows.count;
  if (queued) {
    deps.background(async () => {
      if (leaveRows.count) await deliverLeaveMessages(ctx.tenantId, leaveId, 'leave', deps);
      if (restoreRows.count) await deliverLeaveMessages(ctx.tenantId, leaveId, 'restore', deps);
    });
  }
  return { ...(await leaveDto(db, leaveId, now)), queued };
}
