/**
 * Consultation follow-ups: the "Follow-ups due" list on the Consultations page.
 *
 * When a doctor sets a follow-up date on a consultation, staff (or the
 * doctor) can:
 *
 *   close    with a reason (not needed, booked elsewhere, patient declined…);
 *            it stays closed, with who closed it and when, until reopened
 *   book     pick a free time on that day; booked through the same path as
 *            the Appointments board (slot and leave checks, token, booking
 *            ID, WhatsApp confirmation when the patient consented)
 *   invite   ask the patient on WhatsApp: the doctor's free times for that
 *            day go out as a list (or, outside the 24-hour window, as the
 *            approved "Follow-up visit due" template), and the WhatsApp
 *            booking assistant takes it from there (whatsapp-booking-flow.ts
 *            with `followUp` set): picking a time books it, a taken slot
 *            gets the remaining ones, another day can be asked for, "no"
 *            closes the follow-up as declined. No reply → one reminder after
 *            a day, then the row goes back to due ("no reply").
 *
 * State rules live in src/lib/healthcare/follow-up.ts. Every function takes
 * the request's database client, so a doctor's own login (doctor-scoped
 * client) only reaches their own consultations' follow-ups.
 */

import { Prisma } from '@prisma/client';
import { z } from 'zod';

import {
  allowedActions,
  CLOSE_REASONS,
  currentRecord,
  followUpView,
  INVITE_REMIND_AFTER_MS,
  INVITE_TTL_MS,
  inviteReminderDue,
  LIST_AHEAD_DAYS,
  LIST_PAST_DAYS,
  OFFER_LOOKAHEAD_DAYS,
  offerDay,
  pickListSlots,
  prettyTime12,
  type FollowUpRecord,
  type FollowUpState,
} from '@/lib/healthcare/follow-up';
import { ConflictError, ForbiddenError, getLogger, NotFoundError, systemDb, tenantDb, ValidationError, type AuthContext, type TenantDb } from '../kernel';
import { ConversationRepository } from '../repositories/conversation.repository';
import { availabilityQuerySchema } from '../validators/clinic.validator';
import { appointmentValues, deliverAppointmentMessage, type DeliverInput, type DeliverResult } from './appointment-notify';
import { AppointmentService, CLINIC_TIME_ZONE } from './appointment.service';
import { appointmentsChanged, createFromBoard, boardCreateSchema } from './appointment-board.service';
import { addDays, todayIn } from './availability';
import { bookingRef, notifyTenant, pretty, sendTenantText } from './booking-notify';
import { localHour } from './lead-nurture';
import { isActiveWizard, type WizardState } from './whatsapp-booking-flow';
import { WhatsappTransport } from './whatsapp-transport';

const log = getLogger('follow-up');

// ── schemas ──────────────────────────────────────────────────────────

export const followUpParams = z.object({ id: z.string().uuid() });
export const closeFollowUpSchema = z.object({
  reason: z.enum(CLOSE_REASONS),
  note: z.string().trim().max(500).optional(),
});
export const bookFollowUpSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  /** Send the WhatsApp confirmation (only when the patient consented). */
  notify: z.boolean().default(true),
});
export const inviteFollowUpSchema = z.object({}).passthrough();

// ── helpers ──────────────────────────────────────────────────────────

const dateOnly = (d: Date) => d.toISOString().slice(0, 10);
const drName = (n?: string | null) => (n ? (/^dr\.?\s/i.test(n) ? n : `Dr. ${n}`) : '');
const firstName = (n?: string | null) => (n || '').trim().split(/\s+/)[0] || '';

const consultationInclude = {
  contact: { select: { id: true, name: true, phone: true, email: true, patientProfile: { select: { ageYears: true, gender: true } } } },
  doctor: { select: { id: true, doctorName: true } },
  appointment: {
    select: {
      id: true,
      patientName: true,
      patientAge: true,
      detail: { select: { whatsappConsent: true, patientPhone: true, patientGender: true, patientEmail: true, departmentId: true, department: { select: { id: true, name: true } } } },
    },
  },
  followUp: true,
} as const;

type ConsultationRow = Prisma.ConsultationGetPayload<{ include: typeof consultationInclude }>;
type FollowUpRow = NonNullable<ConsultationRow['followUp']>;

function toRecord(r: FollowUpRow | null): FollowUpRecord | null {
  if (!r) return null;
  return {
    dueDate: dateOnly(r.dueDate),
    status: r.status,
    invitedAt: r.invitedAt,
    inviteExpiresAt: r.inviteExpiresAt,
    reminderSentAt: r.reminderSentAt,
    appointmentId: r.appointmentId,
    bookedAt: r.bookedAt,
    closedAt: r.closedAt,
  };
}

/** WhatsApp may be used when the visit recorded consent (rows without a record came from WhatsApp). */
function messaging(c: ConsultationRow): { phone: string | null; consent: boolean } {
  const phone = (c.appointment.detail?.patientPhone || c.contact.phone || '').replace(/\D/g, '') || null;
  const consent = !c.appointment.detail || c.appointment.detail.whatsappConsent;
  return { phone: phone && phone.length >= 10 ? phone : null, consent };
}

async function loadConsultation(db: TenantDb, consultationId: string): Promise<ConsultationRow & { followUpDate: Date }> {
  // Through the request's client: a doctor's login sees only their own consultations.
  const c = await db.consultation.findFirst({ where: { id: consultationId }, include: consultationInclude });
  if (!c) throw new NotFoundError('Consultation');
  if (!c.followUpDate) throw new ValidationError('This consultation has no follow-up date.');
  if (c.status !== 'completed') throw new ValidationError('Finish the consultation before booking its follow-up.');
  return c as ConsultationRow & { followUpDate: Date };
}

function stateOf(c: ConsultationRow & { followUpDate: Date }, booking: { id: string; date: string; time: string; status: string } | null, later: { id: string; date: string; time: string; status: string } | null, now: Date) {
  return followUpView({
    followUpDate: dateOnly(c.followUpDate),
    today: todayIn(CLINIC_TIME_ZONE, now),
    now,
    record: toRecord(c.followUp),
    booking,
    laterAppointment: later,
  }, CLINIC_TIME_ZONE);
}

async function bookingsFor(db: TenantDb, rows: Array<{ contactId: string; followUp: FollowUpRow | null }>, today: string) {
  const ids = rows.map((r) => r.followUp?.appointmentId).filter((x): x is string => Boolean(x));
  const contacts = [...new Set(rows.map((r) => r.contactId))];
  const [booked, later] = await Promise.all([
    ids.length ? db.appointment.findMany({ where: { id: { in: ids } }, select: { id: true, appointmentDate: true, appointmentTime: true, status: true } }) : [],
    contacts.length
      ? db.appointment.findMany({
          where: { contactId: { in: contacts }, status: 'scheduled', appointmentDate: { gte: new Date(`${today}T00:00:00Z`) } },
          select: { id: true, contactId: true, appointmentDate: true, appointmentTime: true, status: true },
          orderBy: [{ appointmentDate: 'asc' }, { appointmentTime: 'asc' }],
        })
      : [],
  ]);
  const byId = new Map(booked.map((a) => [a.id, { id: a.id, date: dateOnly(a.appointmentDate), time: a.appointmentTime, status: a.status }]));
  const laterByContact = new Map<string, { id: string; date: string; time: string; status: string }>();
  for (const a of later) if (!laterByContact.has(a.contactId)) laterByContact.set(a.contactId, { id: a.id, date: dateOnly(a.appointmentDate), time: a.appointmentTime, status: a.status });
  return { byId, laterByContact };
}

/** The appointment a follow-up row points at, or the patient's next booking. */
async function bookingState(db: TenantDb, c: ConsultationRow & { followUpDate: Date }, now: Date) {
  const { byId, laterByContact } = await bookingsFor(db, [c], todayIn(CLINIC_TIME_ZONE, now));
  return stateOf(c, c.followUp?.appointmentId ? (byId.get(c.followUp.appointmentId) ?? null) : null, laterByContact.get(c.contactId) ?? null, now);
}

function assertAllowed(state: FollowUpState, action: 'close' | 'book' | 'invite' | 'reopen') {
  if (allowedActions(state)[action]) return;
  const why: Record<FollowUpState, string> = {
    booked: 'This follow-up is already booked.',
    closed: 'This follow-up is closed. Reopen it first.',
    invited: 'The patient has already been invited on WhatsApp and has not answered yet.',
    due: 'This follow-up is not closed.',
    overdue: 'This follow-up is not closed.',
  };
  throw new ConflictError(why[state]);
}

/** A doctor's login acts only on their own patients' follow-ups (the scoped client also enforces this). */
function assertDoctor(ctx: Pick<AuthContext, 'doctorId'>, doctorId: string | null) {
  if (ctx.doctorId && doctorId !== ctx.doctorId) throw new ForbiddenError("That follow-up belongs to another doctor's patient.");
}

const rowKey = (c: { id: string; tenantId: string; clinicId: string; contactId: string; doctorId: string | null; followUpDate: Date }) => ({
  tenantId: c.tenantId,
  clinicId: c.clinicId,
  consultationId: c.id,
  contactId: c.contactId,
  doctorId: c.doctorId,
  dueDate: c.followUpDate,
});

const CLEARED = {
  invitedAt: null,
  invitedBy: null,
  inviteChannel: null,
  inviteDate: null,
  inviteExpiresAt: null,
  reminderSentAt: null,
  appointmentId: null,
  bookedAt: null,
  bookedVia: null,
  bookedBy: null,
  closedReason: null,
  closedNote: null,
  closedBy: null,
  closedVia: null,
  closedAt: null,
} as const;

/** Writes the follow-up's row (one per consultation). */
async function saveRow(db: TenantDb, c: Parameters<typeof rowKey>[0], data: Record<string, unknown>) {
  const key = rowKey(c);
  return db.consultationFollowUp.upsert({
    where: { consultationId: c.id },
    create: { ...CLEARED, ...key, ...data } as never,
    update: { ...key, ...data } as never,
  });
}

// ── side effects (injected for tests) ────────────────────────────────

export interface FollowUpDeps {
  now(): Date;
  /** Free slots per day for one doctor (the booking engine). */
  availability(db: TenantDb, doctorId: string, from: string, days: number): Promise<Array<{ date: string; slots: string[]; closedReason: string | null }>>;
  /** The WhatsApp assistant answers this clinic's patients (AI on, routing not "flows only"). */
  assistantOn(tenantId: string): Promise<boolean>;
  /** The conversation the patient's next WhatsApp message lands in. */
  conversation(tenantId: string, contactId: string): Promise<{ id: string; bookingState: unknown }>;
  saveBookingState(tenantId: string, conversationId: string, state: WizardState | null, stage: string): Promise<void>;
  deliver(input: DeliverInput): Promise<DeliverResult>;
  /** Interactive list inside the 24-hour window; false when WhatsApp refused it. */
  sendList(tenantId: string, phone: string, contactId: string, list: SlotList): Promise<boolean>;
  book(db: TenantDb, ctx: { tenantId: string; userId: string }, body: z.infer<typeof boardCreateSchema>): Promise<{ id: string; date: string; time: string; token: number | null; ref: string }>;
}

export interface SlotList {
  bodyText: string;
  buttonLabel: string;
  sectionTitle: string;
  rows: Array<{ id: string; title: string; description?: string }>;
}

async function ownerUserId(tenantId: string): Promise<string> {
  const clinic = await tenantDb(tenantId).clinic.findFirst({ select: { userId: true } });
  if (!clinic) throw new NotFoundError('Clinic');
  return clinic.userId;
}

export const defaultFollowUpDeps: FollowUpDeps = {
  now: () => new Date(),
  async availability(db, doctorId, from, days) {
    const av = await AppointmentService.create(db).availability(availabilityQuerySchema.parse({ doctorId, from, days }));
    return av.days.map((d) => ({ date: d.date, slots: d.slots, closedReason: d.closedReason ?? null }));
  },
  async assistantOn(tenantId) {
    const clinic = await tenantDb(tenantId).clinic.findFirst({ select: { aiSettings: { select: { aiEnabled: true, inboundRoutingMode: true } } } });
    const ai = clinic?.aiSettings;
    return Boolean(ai?.aiEnabled) && ai?.inboundRoutingMode !== 'flows_only';
  },
  async conversation(tenantId, contactId) {
    const repo = new ConversationRepository(tenantDb(tenantId));
    const { id } = await repo.ensureForContact(contactId, await ownerUserId(tenantId));
    const row = await tenantDb(tenantId).conversation.findFirst({ where: { id }, select: { id: true, bookingState: true } });
    return { id, bookingState: row?.bookingState ?? null };
  },
  async saveBookingState(tenantId, conversationId, state, stage) {
    await tenantDb(tenantId).conversation.updateMany({
      where: { id: conversationId },
      data: { bookingState: state === null ? Prisma.DbNull : (state as unknown as Prisma.InputJsonValue), bookingStage: stage },
    });
  },
  deliver: (input) => deliverAppointmentMessage(input),
  async sendList(tenantId, phone, contactId, list) {
    try {
      const transport = await WhatsappTransport.forTenant(tenantDb(tenantId));
      if (!transport) return false;
      const { whatsappMessageId } = await transport.sendInteractiveList({
        to: phone,
        bodyText: list.bodyText,
        buttonLabel: list.buttonLabel,
        sections: [{ title: list.sectionTitle, rows: list.rows }],
      });
      const conversation = await systemDb.conversation.findFirst({ where: { tenantId, contactId }, orderBy: { lastMessageAt: 'desc' }, select: { id: true } });
      if (conversation) {
        const text = `${list.bodyText}\n\n${list.rows.map((r) => `• ${r.title}`).join('\n')}`;
        await systemDb.message.create({ data: { conversationId: conversation.id, senderType: 'bot', contentType: 'interactive', contentText: text, status: 'sent', messageId: whatsappMessageId } });
        await systemDb.conversation.update({ where: { id: conversation.id }, data: { lastMessageText: list.bodyText.slice(0, 500), lastMessageAt: new Date() } });
      }
      return true;
    } catch (error) {
      // Outside the 24-hour window (#131047) or a list WhatsApp refused: the caller falls back to the template.
      log.warn('follow-up slot list not sent', { tenantId, err: error });
      return false;
    }
  },
  async book(db, ctx, body) {
    const row = await createFromBoard(db, ctx, body);
    return { id: row.id, date: row.date, time: row.time, token: row.token, ref: row.ref };
  },
};

// ── list ─────────────────────────────────────────────────────────────

export interface FollowUpItem {
  consultationId: string;
  contactId: string;
  name: string;
  phone: string | null;
  doctor: { id: string; name: string } | null;
  date: string;
  state: FollowUpState;
  overdue: boolean;
  booking: { date: string; time: string } | null;
  invite: { at: string; by: string | null; channel: string | null; date: string | null; expiresAt: string | null; reminded: boolean } | null;
  noReply: boolean;
  closed: { reason: string | null; note: string | null; by: string | null; via: string | null; at: string | null } | null;
  canMessage: boolean;
  actions: ReturnType<typeof allowedActions>;
}

/** Follow-ups for the Consultations page: open ones (and today's bookings), plus recently closed ones. */
export async function listFollowUps(db: TenantDb, now = new Date()): Promise<{ items: FollowUpItem[]; closed: FollowUpItem[] }> {
  const today = todayIn(CLINIC_TIME_ZONE, now);
  const rows = await db.consultation.findMany({
    where: {
      status: 'completed',
      followUpDate: { gte: new Date(`${addDays(today, -LIST_PAST_DAYS)}T00:00:00Z`), lte: new Date(`${addDays(today, LIST_AHEAD_DAYS)}T00:00:00Z`) },
    },
    include: consultationInclude,
    orderBy: { followUpDate: 'asc' },
    take: 150,
  });
  if (!rows.length) return { items: [], closed: [] };
  const { byId, laterByContact } = await bookingsFor(db, rows, today);

  // Names of the staff who invited / closed, for "Closed by Asha · 6 Dec".
  const userIds = [...new Set(rows.flatMap((r) => [r.followUp?.closedBy, r.followUp?.invitedBy]).filter((x): x is string => Boolean(x)))];
  const profiles = userIds.length ? await db.profile.findMany({ where: { userId: { in: userIds } }, select: { userId: true, fullName: true, email: true } }) : [];
  const who = new Map(profiles.map((p) => [p.userId, p.fullName || p.email]));

  const items: FollowUpItem[] = [];
  const closed: FollowUpItem[] = [];
  for (const c of rows as Array<ConsultationRow & { followUpDate: Date }>) {
    const record = currentRecord(toRecord(c.followUp), dateOnly(c.followUpDate)) ? c.followUp : null;
    const view = stateOf(c, record?.appointmentId ? (byId.get(record.appointmentId) ?? null) : null, laterByContact.get(c.contactId) ?? null, now);
    const { phone, consent } = messaging(c);
    const item: FollowUpItem = {
      consultationId: c.id,
      contactId: c.contactId,
      name: c.appointment.patientName || c.contact.name || 'Patient',
      phone: c.contact.phone ?? null,
      doctor: c.doctor ? { id: c.doctor.id, name: c.doctor.doctorName } : null,
      date: dateOnly(c.followUpDate),
      state: view.state,
      overdue: view.state === 'overdue',
      booking: view.booking,
      invite: record?.invitedAt
        ? {
            at: record.invitedAt.toISOString(),
            by: record.invitedBy ? (who.get(record.invitedBy) ?? null) : null,
            channel: record.inviteChannel,
            date: record.inviteDate ? dateOnly(record.inviteDate) : null,
            expiresAt: record.inviteExpiresAt?.toISOString() ?? null,
            reminded: view.reminded,
          }
        : null,
      noReply: view.noReply,
      closed:
        view.state === 'closed' && record
          ? { reason: record.closedReason, note: record.closedNote, by: record.closedBy ? (who.get(record.closedBy) ?? null) : null, via: record.closedVia, at: record.closedAt?.toISOString() ?? null }
          : null,
      canMessage: Boolean(phone && consent),
      actions: allowedActions(view.state),
    };
    if (view.state === 'closed') closed.push(item);
    else if (view.visible) items.push(item);
  }
  closed.sort((a, b) => (b.closed?.at ?? '').localeCompare(a.closed?.at ?? ''));
  return { items: items.slice(0, 60), closed: closed.slice(0, 30) };
}

// ── details for the dialogs ──────────────────────────────────────────

/** What the book / invite dialogs need: the state, the day to offer and how WhatsApp would go. */
export async function followUpDetail(db: TenantDb, ctx: AuthContext, consultationId: string, deps: FollowUpDeps = defaultFollowUpDeps) {
  const c = await loadConsultation(db, consultationId);
  assertDoctor(ctx, c.doctorId);
  const now = deps.now();
  const today = todayIn(CLINIC_TIME_ZONE, now);
  const view = await bookingState(db, c, now);
  const date = dateOnly(c.followUpDate);
  const days = c.doctorId ? await deps.availability(db, c.doctorId, date < today ? today : date, OFFER_LOOKAHEAD_DAYS).catch(() => []) : [];
  const offer = offerDay(days, date, today);
  const due = days.find((d) => d.date === (date < today ? today : date));
  const { phone, consent } = messaging(c);
  return {
    consultationId: c.id,
    patient: { name: c.appointment.patientName || c.contact.name || 'Patient', phone },
    doctor: c.doctor ? { id: c.doctor.id, name: c.doctor.doctorName } : null,
    date,
    state: view.state,
    actions: allowedActions(view.state),
    dueDay: due ? { date: due.date, slots: due.slots, closedReason: due.closedReason } : null,
    offer,
    whatsapp: { consent, phone: Boolean(phone), assistantOn: await deps.assistantOn(c.tenantId) },
  };
}

// ── close / reopen ───────────────────────────────────────────────────

/** Ends an invitation's chat booking if it is still waiting in the patient's conversation. */
async function dropInvitation(c: { tenantId: string; contactId: string }, followUpId: string | undefined, deps: FollowUpDeps) {
  if (!followUpId) return;
  try {
    const conv = await deps.conversation(c.tenantId, c.contactId);
    const s = conv.bookingState as Partial<WizardState> | null;
    if (s && s.flow === 'wizard' && s.followUp?.id === followUpId) await deps.saveBookingState(c.tenantId, conv.id, null, 'idle');
  } catch (error) {
    log.warn('follow-up invitation not cleared from the chat', { err: error });
  }
}

export async function closeFollowUp(db: TenantDb, ctx: AuthContext, consultationId: string, body: z.infer<typeof closeFollowUpSchema>, deps: FollowUpDeps = defaultFollowUpDeps) {
  const c = await loadConsultation(db, consultationId);
  assertDoctor(ctx, c.doctorId);
  const now = deps.now();
  const view = await bookingState(db, c, now);
  assertAllowed(view.state, 'close');
  if (body.reason === 'other' && !body.note) throw new ValidationError('Add a short note for "Other".');
  const row = await saveRow(db, c, {
    status: 'closed',
    closedReason: body.reason,
    closedNote: body.note || null,
    closedBy: ctx.userId,
    closedVia: 'staff',
    closedAt: now,
  });
  if (view.state === 'invited') await dropInvitation(c, row.id, deps);
  appointmentsChanged(c.tenantId, { kind: 'follow_up' });
  return { state: 'closed' as const };
}

export async function reopenFollowUp(db: TenantDb, ctx: AuthContext, consultationId: string, deps: FollowUpDeps = defaultFollowUpDeps) {
  const c = await loadConsultation(db, consultationId);
  assertDoctor(ctx, c.doctorId);
  const view = await bookingState(db, c, deps.now());
  assertAllowed(view.state, 'reopen');
  await saveRow(db, c, { status: 'due', ...CLEARED });
  appointmentsChanged(c.tenantId, { kind: 'follow_up' });
  return { state: (await bookingState(db, await loadConsultation(db, consultationId), deps.now())).state };
}

// ── book now (staff picks the slot) ─────────────────────────────────

export async function bookFollowUp(db: TenantDb, ctx: AuthContext, consultationId: string, body: z.infer<typeof bookFollowUpSchema>, deps: FollowUpDeps = defaultFollowUpDeps) {
  const c = await loadConsultation(db, consultationId);
  assertDoctor(ctx, c.doctorId);
  if (!c.doctorId) throw new ValidationError('This consultation has no doctor. Book the follow-up from Appointments.');
  const now = deps.now();
  const view = await bookingState(db, c, now);
  assertAllowed(view.state, 'book');
  if (body.date < todayIn(CLINIC_TIME_ZONE, now)) throw new ValidationError('Pick today or a later date.');

  const { phone, consent } = messaging(c);
  const detail = c.appointment.detail;
  const age = c.appointment.patientAge ?? (c.contact.patientProfile?.ageYears != null ? String(c.contact.patientProfile.ageYears) : '');
  const gender = detail?.patientGender ?? c.contact.patientProfile?.gender ?? undefined;
  // Same path as the Appointments board: slot offered (leave, closures, hours), no double booking, token, booking ID.
  const appt = await deps.book(db, ctx, boardCreateSchema.parse({
    name: c.appointment.patientName || c.contact.name || 'Patient',
    phone: phone ?? '',
    email: detail?.patientEmail || c.contact.email || '',
    age: /^\d{1,3}$/.test(age) ? age : undefined,
    gender: gender && ['male', 'female', 'other', 'prefer_not_to_say'].includes(gender) ? gender : undefined,
    doctorId: c.doctorId,
    departmentId: detail?.departmentId ?? undefined,
    date: body.date,
    time: body.time,
    complaint: 'Follow-up visit',
    whatsappConsent: Boolean(body.notify && consent && phone),
    appointmentType: 'follow_up',
  }));
  const row = await saveRow(db, c, { status: 'booked', appointmentId: appt.id, bookedAt: now, bookedVia: 'staff', bookedBy: ctx.userId });
  if (view.state === 'invited') await dropInvitation(c, row.id, deps);
  return { state: 'booked' as const, appointment: appt };
}

// ── invite on WhatsApp ───────────────────────────────────────────────

function inviteText(o: { patient: string; doctor: string; clinic: string; date: string; dueDate: string; moved: boolean; shown: number; total: number }): string {
  const hi = firstName(o.patient);
  const day = pretty(o.date);
  const lead = o.moved
    ? `${o.doctor} advised a follow-up visit on ${pretty(o.dueDate)}. The nearest day with free times is *${day}*.`
    : `${o.doctor} advised a follow-up visit on *${day}*.`;
  const more = o.total > o.shown ? ' More times are free too: just reply with the time you would like.' : '';
  return `Hi${hi ? ` ${hi}` : ''}! 👋 ${lead}\n\nTap *See times* and pick the one that suits you, and we will book it right away.${more}\n\nAnother day suits you better? Just reply with the date.`;
}

function slotList(text: string, date: string, slots: string[]): SlotList {
  const shown = pickListSlots(slots);
  return {
    bodyText: text.slice(0, 1024),
    buttonLabel: 'See times',
    sectionTitle: pretty(date).slice(0, 24),
    rows: shown.map((t) => ({ id: `followup:${t}`, title: prettyTime12(t), description: t < '12:00' ? 'Morning' : t < '16:00' ? 'Afternoon' : 'Evening' })),
  };
}

export async function inviteFollowUp(db: TenantDb, ctx: AuthContext, consultationId: string, deps: FollowUpDeps = defaultFollowUpDeps) {
  const c = await loadConsultation(db, consultationId);
  assertDoctor(ctx, c.doctorId);
  if (!c.doctorId || !c.doctor) throw new ValidationError('This consultation has no doctor to book the follow-up with.');
  const now = deps.now();
  const today = todayIn(CLINIC_TIME_ZONE, now);
  const view = await bookingState(db, c, now);
  assertAllowed(view.state, 'invite');

  const { phone, consent } = messaging(c);
  if (!phone) throw new ValidationError('This patient has no WhatsApp number. Book the follow-up here instead.');
  if (!consent) throw new ValidationError('The patient has not agreed to WhatsApp messages. Book the follow-up here, or call them.');
  if (!(await deps.assistantOn(c.tenantId))) {
    throw new ConflictError("The WhatsApp assistant is off, so nobody would read the patient's answer. Turn on the AI assistant (AI Settings) or book the follow-up here.");
  }

  const dueDate = dateOnly(c.followUpDate);
  const days = await deps.availability(db, c.doctorId, dueDate < today ? today : dueDate, OFFER_LOOKAHEAD_DAYS);
  const offer = offerDay(days, dueDate, today);
  if (!offer) throw new ConflictError(`${drName(c.doctor.doctorName)} has no free times in the next ${OFFER_LOOKAHEAD_DAYS} days. Book the follow-up from Appointments when a day opens up.`);

  // Never take over a booking the patient is in the middle of.
  const conv = await deps.conversation(c.tenantId, c.contactId);
  const current = conv.bookingState;
  if (isActiveWizard(current, now.getTime()) && !(current as WizardState).followUp) {
    throw new ConflictError('The patient is booking an appointment on WhatsApp right now. Try again in a little while, or book the follow-up here.');
  }

  const row = await saveRow(db, c, { status: 'due' });
  const expiresAt = new Date(now.getTime() + INVITE_TTL_MS);
  const clinic = await db.clinic.findFirst({ where: { id: c.clinicId }, select: { clinicName: true } });
  const doctor = drName(c.doctor.doctorName);
  const patient = c.appointment.patientName || c.contact.name || 'Patient';
  const list = slotList(inviteText({ patient, doctor, clinic: clinic?.clinicName ?? '', date: offer.date, dueDate, moved: offer.moved, shown: Math.min(offer.slots.length, 10), total: offer.slots.length }), offer.date, offer.slots);

  // Inside the 24-hour window the list goes out; outside it, the approved template.
  let channel = 'template' as 'list' | 'template';
  const result = await deps.deliver({
    tenantId: c.tenantId,
    appointmentId: c.appointmentId,
    contactId: c.contactId,
    phone,
    consent,
    event: 'followup_invite',
    eventKey: `followup_invite@${row.id}:${now.getTime()}`,
    text: list.bodyText,
    values: {
      ...appointmentValues({ patientName: patient, contactName: c.contact.name, businessName: clinic?.clinicName ?? 'our clinic', date: offer.date, time: '00:00', doctorName: c.doctor.doctorName, ref: bookingRef(c.appointmentId) }),
      doctor_name: doctor,
    },
    deps: {
      sendText: async (tenantId, to, _text, contactId) => {
        const ok = await deps.sendList(tenantId, to, contactId ?? c.contactId, list);
        if (ok) channel = 'list';
        return ok;
      },
    },
  });

  if (result.status !== 'sent') {
    const reason: Record<string, string> = {
      blocked_no_template:
        'The patient has not messaged the clinic in the last 24 hours, so WhatsApp only allows the approved "Follow-up visit due" template, and it is not approved yet. Submit it under WhatsApp templates, or book the follow-up here.',
      skipped_no_consent: 'The patient has not agreed to WhatsApp messages.',
      duplicate: 'This invitation was already sent.',
    };
    throw new ConflictError(reason[result.status] ?? `WhatsApp did not deliver the invitation${result.error ? `: ${result.error}` : '.'}`);
  }

  await saveRow(db, c, {
    status: 'invited',
    invitedAt: now,
    invitedBy: ctx.userId,
    inviteChannel: channel,
    inviteDate: new Date(`${offer.date}T00:00:00Z`),
    inviteExpiresAt: expiresAt,
    reminderSentAt: null,
    appointmentId: null,
    bookedAt: null,
    closedReason: null,
    closedAt: null,
    closedBy: null,
    closedVia: null,
    closedNote: null,
  });

  // The WhatsApp booking assistant picks up the patient's answer from here.
  const age = c.appointment.patientAge ?? (c.contact.patientProfile?.ageYears != null ? String(c.contact.patientProfile.ageYears) : '0');
  const dept = c.appointment.detail?.department;
  const state: WizardState = {
    flow: 'wizard',
    updatedAt: now.getTime(),
    invalid: 0,
    lang: 'en',
    mode: 'book',
    name: patient,
    age: age || '0',
    doctorId: c.doctorId,
    doctorName: c.doctor.doctorName,
    departmentId: dept?.id,
    departmentName: dept?.name,
    date: offer.date,
    awaiting: channel === 'list' ? 'time' : undefined,
    options: channel === 'list' ? offer.slots.slice(0, 24) : [],
    followUp: { id: row.id, expiresAt: expiresAt.getTime(), pending: channel === 'template' },
  };
  await deps.saveBookingState(c.tenantId, conv.id, state, 'followup_invite');
  appointmentsChanged(c.tenantId, { kind: 'follow_up' });
  return { state: 'invited' as const, channel, date: offer.date, moved: offer.moved, slots: offer.slots.length };
}

// ── answers from WhatsApp (called by the booking assistant) ─────────

/** The patient picked a time in the chat and it was booked. */
export async function markFollowUpBooked(tenantId: string, followUpId: string, appointmentId: string, now = new Date()): Promise<boolean> {
  const db = tenantDb(tenantId);
  const appt = await db.appointment.findFirst({ where: { id: appointmentId }, select: { contactId: true } });
  const row = await db.consultationFollowUp.findFirst({ where: { id: followUpId }, select: { contactId: true, status: true } });
  // Only the patient's own booking closes their invitation; a closed follow-up stays closed.
  if (!appt || !row || row.contactId !== appt.contactId || row.status === 'closed') return false;
  await db.consultationFollowUp.updateMany({
    where: { id: followUpId },
    data: { status: 'booked', appointmentId, bookedAt: now, bookedVia: 'whatsapp', bookedBy: null },
  });
  appointmentsChanged(tenantId, { id: appointmentId, kind: 'follow_up' });
  notifyTenant(tenantId, { type: 'booking', title: 'Follow-up booked on WhatsApp', body: 'The patient picked a time from the follow-up invitation.', href: '/healthcare/consultations' });
  return true;
}

/** The patient said no to the invitation in the chat. */
export async function markFollowUpDeclined(tenantId: string, followUpId: string, now = new Date()): Promise<boolean> {
  const res = await tenantDb(tenantId).consultationFollowUp.updateMany({
    where: { id: followUpId, status: 'invited' },
    data: { status: 'closed', closedReason: 'patient_declined', closedVia: 'whatsapp', closedBy: null, closedAt: now, closedNote: 'Declined on WhatsApp.' },
  });
  if (res.count) appointmentsChanged(tenantId, { kind: 'follow_up' });
  return res.count > 0;
}

// ── one reminder (server ticker) ────────────────────────────────────

const SEND_FROM = 9;
const SEND_TO = 21;

/** Invitations unanswered for a day get one reminder (daytime only); then they expire back to due. */
export async function runFollowUpInviteReminders(now = new Date(), deps: FollowUpDeps = defaultFollowUpDeps): Promise<{ checked: number; sent: number }> {
  const h = localHour(now, CLINIC_TIME_ZONE);
  if (h < SEND_FROM || h >= SEND_TO) return { checked: 0, sent: 0 };
  const rows = await systemDb.consultationFollowUp.findMany({
    where: { status: 'invited', reminderSentAt: null, invitedAt: { lte: new Date(now.getTime() - INVITE_REMIND_AFTER_MS) }, inviteExpiresAt: { gt: now } },
    include: { consultation: { include: consultationInclude } },
    take: 50,
  });
  let sent = 0;
  for (const r of rows) {
    if (!inviteReminderDue({ status: r.status, invitedAt: r.invitedAt, inviteExpiresAt: r.inviteExpiresAt, reminderSentAt: r.reminderSentAt }, now)) continue;
    const c = r.consultation as ConsultationRow;
    if (!c.followUpDate || dateOnly(c.followUpDate) !== dateOnly(r.dueDate) || !c.doctor) continue;
    // Claim first so two ticks never remind twice; the reminder also gives the patient another day.
    const expiresAt = new Date(Math.max(r.inviteExpiresAt!.getTime(), now.getTime() + INVITE_REMIND_AFTER_MS));
    const claimed = await systemDb.consultationFollowUp.updateMany({ where: { id: r.id, reminderSentAt: null, status: 'invited' }, data: { reminderSentAt: now, inviteExpiresAt: expiresAt } });
    if (claimed.count !== 1) continue;
    try {
      const { laterByContact } = await bookingsFor(tenantDb(r.tenantId), [c], todayIn(CLINIC_TIME_ZONE, now));
      if (laterByContact.get(c.contactId)) continue; // booked meanwhile, some other way
      const { phone, consent } = messaging(c);
      if (!phone || !consent) continue;
      const clinic = await tenantDb(r.tenantId).clinic.findFirst({ select: { clinicName: true } });
      const date = r.inviteDate ? dateOnly(r.inviteDate) : dateOnly(c.followUpDate);
      const patient = c.appointment.patientName || c.contact.name || 'Patient';
      let channel = 'template' as 'text' | 'template';
      const res = await deps.deliver({
        tenantId: r.tenantId,
        appointmentId: c.appointmentId,
        contactId: c.contactId,
        phone,
        consent,
        event: 'followup_invite',
        eventKey: `followup_reminder@${r.id}`,
        text: `Hi${firstName(patient) ? ` ${firstName(patient)}` : ''}, a gentle reminder 🙏 ${drName(c.doctor.doctorName)} advised a follow-up visit on *${pretty(date)}*. Reply with a time that suits you (for example *11 am*) and we will book it, or reply *no* if you don't need it.`,
        values: {
          ...appointmentValues({ patientName: patient, contactName: c.contact.name, businessName: clinic?.clinicName ?? 'our clinic', date, time: '00:00', doctorName: c.doctor.doctorName }),
          doctor_name: drName(c.doctor.doctorName),
        },
        deps: {
          sendText: async (tenantId, to, text, contactId) => {
            const ok = await sendTenantText(tenantId, to, text, contactId ?? undefined);
            if (ok) channel = 'text';
            return ok;
          },
        },
      });
      if (res.status !== 'sent') {
        log.info('follow-up reminder not sent', { followUpId: r.id, status: res.status });
        continue;
      }
      sent += 1;
      // Keep the chat booking answerable; a template reminder makes the next reply show the times again.
      const conv = await deps.conversation(r.tenantId, c.contactId);
      const s = conv.bookingState as WizardState | null;
      if (s && s.flow === 'wizard' && s.followUp?.id === r.id) {
        await deps.saveBookingState(r.tenantId, conv.id, { ...s, followUp: { ...s.followUp, expiresAt: expiresAt.getTime(), pending: channel === 'template' ? true : s.followUp.pending } }, 'followup_invite');
      }
    } catch (error) {
      log.warn('follow-up reminder failed', { followUpId: r.id, err: error });
    }
  }
  return { checked: rows.length, sent };
}
