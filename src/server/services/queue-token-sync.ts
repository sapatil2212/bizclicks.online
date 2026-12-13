/**
 * Keeps each patient's queue number (token) in step with the doctor's day.
 *
 * A token is the position of the appointment's slot in the doctor's schedule
 * (see AppointmentService.slotNumber), and the live queue, the waiting-room
 * screen and the patient's queue page all number it that way. The number the
 * patient was told is stored in `Appointment.remindersSent.token`. The two
 * drift apart when the appointment moves to another slot, or when the
 * schedule itself changes (new timings, slot length, a part-day leave), so
 * every later slot is renumbered.
 *
 * syncDoctorDayTokens compares them for one doctor and day, stores the new
 * number and, when asked, tells each affected patient on WhatsApp with the
 * new number, time and booking ID. It runs after schedule edits and
 * reschedules, and every few minutes from the reminder ticker as a safety
 * net, so a change made any other way is still caught before the visit.
 */

import type { Prisma } from '@prisma/client';

import { patientQueueKey } from '@/lib/healthcare/queue-display-key';
import { getLogger, systemDb, tenantDb } from '../kernel';
import { configuredSiteUrl, publicSiteUrl } from '../site-origin';
import { appointmentValues, deliverAppointmentMessage } from './appointment-notify';
import { CLINIC_TIME_ZONE } from './appointment.service';
import { todayIn } from './availability';
import { bookingRef, doctorTitle, pretty, prettyTime } from './booking-notify';

const log = getLogger('queue-token-sync');

export interface BoardCellLike {
  token: number;
  time: string;
  past: boolean;
  appointment: { id: string; state: string } | null;
}

export interface TokenChange {
  appointmentId: string;
  /** The number the patient was told, or null when none was recorded. */
  from: number | null;
  to: number;
  time: string;
}

/**
 * Which appointments need a new token (pure, unit tested). Only patients who
 * are still waiting for a slot that has not passed: once called in, seen or
 * marked no-show, the number no longer matters to them.
 */
export function planTokenChanges(cells: BoardCellLike[], recorded: Map<string, number | null>): TokenChange[] {
  const out: TokenChange[] = [];
  for (const c of cells) {
    if (!c.appointment || c.appointment.state !== 'waiting' || c.past) continue;
    if (!recorded.has(c.appointment.id)) continue;
    const from = recorded.get(c.appointment.id) ?? null;
    if (from === c.token) continue;
    out.push({ appointmentId: c.appointment.id, from, to: c.token, time: c.time });
  }
  return out;
}

export function tokenChangedText(o: { name: string; clinic: string; doctor: string | null; date: string; time: string; to: number; from: number; ref: string; link: string }): string {
  return [
    `Hi ${o.name}, your queue number at *${o.clinic}* has been updated. 🔄`,
    ``,
    o.doctor ? `🩺 ${doctorTitle(o.doctor)}` : null,
    `📅 ${pretty(o.date)} · ⏰ ${prettyTime(o.time)}`,
    `🎟️ New queue no: *${o.to}* (was ${o.from})`,
    `🆔 ${o.ref}`,
    ``,
    o.link ? `Follow the live queue here: ${o.link}` : null,
    o.link ? `` : null,
    `Please use your new number when you arrive. Reply here if you have any questions.`,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

async function patientLinkBase(): Promise<string> {
  const { isPublicOrigin } = await import('./appointment-lifecycle');
  return [configuredSiteUrl(), publicSiteUrl()].find((o) => isPublicOrigin(o)) ?? '';
}

const recordOf = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * Brings one doctor's day in line. `onlyIds` limits it to some appointments
 * (a reschedule). With `notify`, patients who had been given a number are
 * told the new one; a patient with no number yet just gets it recorded.
 */
export async function syncDoctorDayTokens(input: {
  tenantId: string;
  clinicId: string;
  doctorId: string;
  date: string;
  notify: boolean;
  onlyIds?: string[];
  now?: Date;
}): Promise<Array<TokenChange & { messaged: boolean }>> {
  const now = input.now ?? new Date();
  if (input.date < todayIn(CLINIC_TIME_ZONE, now)) return [];
  const db = tenantDb(input.tenantId);
  const { doctorBoard } = await import('./live-queue.service');
  const board = await doctorBoard(db, input.clinicId, input.doctorId, input.date, now);
  if (board.when === 'past') return [];

  const ids = board.cells.map((c) => c.appointment?.id).filter((id): id is string => Boolean(id) && (!input.onlyIds || input.onlyIds.includes(id!)));
  if (!ids.length) return [];
  const rows = await db.appointment.findMany({
    where: { id: { in: ids }, clinicId: input.clinicId, status: 'scheduled' },
    include: {
      contact: { select: { phone: true, name: true } },
      doctor: { select: { doctorName: true, specialization: true } },
      clinic: { select: { clinicName: true } },
      detail: { select: { whatsappConsent: true, appointmentRef: true, patientPhone: true, department: { select: { name: true } } } },
    },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const recorded = new Map(rows.map((r) => [r.id, ((t) => (typeof t === 'number' ? t : null))(recordOf(r.remindersSent).token)]));
  const changes = planTokenChanges(board.cells, recorded);
  if (!changes.length) return [];

  const site = input.notify ? await patientLinkBase() : '';
  const done: Array<TokenChange & { messaged: boolean }> = [];
  for (const c of changes) {
    const row = byId.get(c.appointmentId)!;
    const record = recordOf(row.remindersSent);
    const slotKey = `${input.date} ${row.appointmentTime}`;
    // Only if nobody else changed the row in the meantime (a reminder being claimed, a move).
    const saved = await db.appointment.updateMany({
      where: { id: row.id, updatedAt: row.updatedAt },
      data: { remindersSent: { ...record, token: c.to, tokenSlot: slotKey, ...(c.from !== null ? { tokenChangedFrom: c.from, tokenChangedAt: now.toISOString() } : {}) } as Prisma.InputJsonObject },
    });
    if (!saved.count) continue;

    let messaged = false;
    const phone = row.detail?.patientPhone || row.contact?.phone;
    const consent = !row.detail || row.detail.whatsappConsent;
    if (input.notify && c.from !== null && phone && consent) {
      const ref = row.detail?.appointmentRef ?? bookingRef(row.id);
      const link = site ? `${site}/queue/my/${patientQueueKey(row.id)}` : '';
      const res = await deliverAppointmentMessage({
        tenantId: input.tenantId,
        appointmentId: row.id,
        contactId: row.contactId,
        phone,
        consent,
        event: 'rescheduled',
        // One message per new number for this slot, however often the check runs.
        eventKey: `token_changed@${slotKey}#${c.to}`,
        text: tokenChangedText({
          name: row.patientName || row.contact?.name || 'there',
          clinic: row.clinic.clinicName,
          doctor: row.doctor?.doctorName ?? null,
          date: input.date,
          time: row.appointmentTime,
          to: c.to,
          from: c.from,
          ref,
          link,
        }),
        values: appointmentValues({
          patientName: row.patientName,
          contactName: row.contact?.name,
          businessName: row.clinic.clinicName,
          date: input.date,
          time: row.appointmentTime,
          doctorName: row.doctor?.doctorName,
          department: row.detail?.department?.name ?? row.doctor?.specialization,
          ref,
          token: c.to,
          statusLink: link || null,
          statusKey: link ? patientQueueKey(row.id) : null,
        }),
      });
      messaged = res.status === 'sent' || res.status === 'duplicate';
    }
    done.push({ ...c, messaged });
  }
  if (done.length) log.info('queue numbers updated', { clinicId: input.clinicId, doctorId: input.doctorId, date: input.date, changed: done.length, messaged: done.filter((d) => d.messaged).length });
  return done;
}

/**
 * Every upcoming doctor-day of a clinic (or of one doctor) that has
 * scheduled appointments. Run after the clinic's timings or a doctor's
 * schedule or leaves are saved.
 */
export async function syncClinicQueueTokens(input: { clinicId: string; doctorId?: string; days?: number; notify?: boolean; now?: Date }): Promise<number> {
  const now = input.now ?? new Date();
  const clinic = await systemDb.clinic.findUnique({ where: { id: input.clinicId }, select: { id: true, tenantId: true } });
  if (!clinic) return 0;
  const today = todayIn(CLINIC_TIME_ZONE, now);
  const until = new Date(`${today}T00:00:00Z`);
  until.setUTCDate(until.getUTCDate() + (input.days ?? 60));
  const groups = await systemDb.appointment.groupBy({
    by: ['doctorId', 'appointmentDate'],
    where: { clinicId: clinic.id, ...(input.doctorId ? { doctorId: input.doctorId } : { doctorId: { not: null } }), status: 'scheduled', appointmentDate: { gte: new Date(`${today}T00:00:00Z`), lte: until } },
  });
  let changed = 0;
  for (const g of groups) {
    if (!g.doctorId) continue;
    try {
      const res = await syncDoctorDayTokens({ tenantId: clinic.tenantId, clinicId: clinic.id, doctorId: g.doctorId, date: g.appointmentDate.toISOString().slice(0, 10), notify: input.notify ?? true, now });
      changed += res.length;
    } catch (error) {
      log.warn('queue number check failed', { clinicId: clinic.id, doctorId: g.doctorId, err: error });
    }
  }
  return changed;
}

let lastSweep = 0;
const SWEEP_EVERY_MS = 5 * 60_000;

/**
 * Safety net for the reminder ticker: at most every five minutes, checks the
 * next week of every clinic so a renumbering made any other way still
 * reaches the patient (and the reminders carry the right number).
 */
export async function sweepQueueTokens(now = new Date()): Promise<number> {
  if (now.getTime() - lastSweep < SWEEP_EVERY_MS) return 0;
  lastSweep = now.getTime();
  const today = todayIn(CLINIC_TIME_ZONE, now);
  const until = new Date(`${today}T00:00:00Z`);
  until.setUTCDate(until.getUTCDate() + 7);
  const clinics = await systemDb.appointment.groupBy({
    by: ['clinicId'],
    where: { status: 'scheduled', doctorId: { not: null }, appointmentDate: { gte: new Date(`${today}T00:00:00Z`), lte: until } },
  });
  let changed = 0;
  for (const c of clinics) changed += await syncClinicQueueTokens({ clinicId: c.clinicId, days: 7, now }).catch(() => 0);
  return changed;
}

/**
 * After an appointment moves to another slot: forget the old number and work
 * out the new one, without messaging (the caller's own "moved" message
 * carries it). Returns the new number, or null when it has none.
 */
export async function refreshTokenAfterReschedule(tenantId: string, appointmentId: string, now = new Date()): Promise<number | null> {
  const db = tenantDb(tenantId);
  const row = await db.appointment.findUnique({ where: { id: appointmentId }, select: { id: true, clinicId: true, doctorId: true, appointmentDate: true, remindersSent: true } });
  if (!row?.doctorId) return null;
  const record = recordOf(row.remindersSent);
  const previous = record.token;
  const rest = { ...record };
  delete rest.token;
  delete rest.tokenSlot;
  await db.appointment.updateMany({ where: { id: row.id }, data: { remindersSent: { ...rest, ...(typeof previous === 'number' ? { previousToken: previous } : {}) } as Prisma.InputJsonObject } });
  await syncDoctorDayTokens({ tenantId, clinicId: row.clinicId, doctorId: row.doctorId, date: row.appointmentDate.toISOString().slice(0, 10), notify: false, onlyIds: [row.id], now });
  const after = await db.appointment.findUnique({ where: { id: row.id }, select: { remindersSent: true } });
  const token = recordOf(after?.remindersSent).token;
  return typeof token === 'number' ? token : null;
}
