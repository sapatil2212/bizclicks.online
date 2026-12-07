/**
 * Follow-up rules for the Consultations page "Follow-ups due" list.
 *
 * A consultation with a follow-up date is one follow-up. Its state comes
 * from the consultation's date, the stored `ConsultationFollowUp` row (if
 * any) and whether the patient already has a later appointment:
 *
 *   closed    staff closed it (not needed, booked elsewhere...) or the
 *             patient declined on WhatsApp; stays closed until reopened
 *   booked    an appointment was booked for it (from the list or by the
 *             patient on WhatsApp); shown for the day it was booked, then
 *             it drops off the list
 *   invited   a WhatsApp invitation is waiting for the patient's reply
 *   due       not handled yet; `overdue` once the date has passed
 *
 * A stored row only counts while its `dueDate` still matches the
 * consultation's follow-up date: if the doctor moves the date, the old
 * invitation / closure no longer applies and the follow-up is due again.
 *
 * Pure (no database), so the rules are unit-tested directly.
 */

export const CLOSE_REASONS = ['not_needed', 'booked_elsewhere', 'patient_declined', 'unreachable', 'other'] as const;
export type CloseReason = (typeof CLOSE_REASONS)[number];

export const CLOSE_REASON_LABEL: Record<CloseReason, string> = {
  not_needed: 'Not needed',
  booked_elsewhere: 'Booked elsewhere',
  patient_declined: 'Patient declined',
  unreachable: 'Could not reach patient',
  other: 'Other',
};

export type FollowUpState = 'due' | 'overdue' | 'invited' | 'booked' | 'closed';

/** How long a WhatsApp invitation waits for the patient. */
export const INVITE_TTL_MS = 48 * 60 * 60 * 1000;
/** No reply after this long → one reminder (then the row goes back to due). */
export const INVITE_REMIND_AFTER_MS = 24 * 60 * 60 * 1000;
/** How far back overdue follow-ups stay on the list, and how far ahead upcoming ones show. */
export const LIST_PAST_DAYS = 30;
export const LIST_AHEAD_DAYS = 14;
/** When the follow-up date has no free slot, the invitation offers the next day that has one, this far ahead at most. */
export const OFFER_LOOKAHEAD_DAYS = 14;

export interface FollowUpRecord {
  dueDate: string;
  status: string;
  invitedAt: Date | null;
  inviteExpiresAt: Date | null;
  reminderSentAt: Date | null;
  appointmentId: string | null;
  bookedAt: Date | null;
  closedAt: Date | null;
}

export interface BookedAppointment {
  id: string;
  date: string;
  time: string;
  status: string;
}

export interface FollowUpInput {
  /** Consultation.followUpDate (YYYY-MM-DD). */
  followUpDate: string;
  /** Clinic-local today (YYYY-MM-DD). */
  today: string;
  now: Date;
  record: FollowUpRecord | null;
  /** The appointment the record points at (null when missing or deleted). */
  booking: BookedAppointment | null;
  /** The patient's earliest scheduled appointment from today on, with any doctor. */
  laterAppointment: BookedAppointment | null;
}

export interface FollowUpView {
  state: FollowUpState;
  /** The booked visit, when state is "booked". */
  booking: { date: string; time: string } | null;
  /** An invitation went out and expired without an answer. */
  noReply: boolean;
  /** One reminder was sent for the current invitation. */
  reminded: boolean;
  /** Should the row be on the list? (booked rows drop off after the day they were booked) */
  visible: boolean;
}

/** The record applies only while its date matches the consultation's current follow-up date. */
export function currentRecord(record: FollowUpRecord | null, followUpDate: string): FollowUpRecord | null {
  return record && record.dueDate === followUpDate ? record : null;
}

const dayOf = (d: Date, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

export function followUpView(input: FollowUpInput, timeZone = 'Asia/Kolkata'): FollowUpView {
  const { followUpDate, today, now, booking, laterAppointment } = input;
  const record = currentRecord(input.record, followUpDate);
  const dueOrOverdue: FollowUpState = followUpDate < today ? 'overdue' : 'due';
  const base = { booking: null, noReply: false, reminded: false };

  if (record?.status === 'closed') return { ...base, state: 'closed', visible: false };

  if (record?.status === 'booked' && booking && booking.status !== 'cancelled') {
    const bookedToday = Boolean(record.bookedAt && dayOf(record.bookedAt, timeZone) === today);
    return { ...base, state: 'booked', booking: { date: booking.date, time: booking.time }, visible: bookedToday };
  }

  // Booked some other way (Appointments page, the patient on WhatsApp on their own): already handled.
  if (laterAppointment && laterAppointment.status === 'scheduled') {
    return { ...base, state: 'booked', booking: { date: laterAppointment.date, time: laterAppointment.time }, visible: false };
  }

  if (record?.status === 'invited') {
    const live = Boolean(record.inviteExpiresAt && record.inviteExpiresAt.getTime() > now.getTime());
    if (live) return { ...base, state: 'invited', reminded: Boolean(record.reminderSentAt), visible: true };
    // No reply: back on the due list, marked so staff can call instead.
    return { ...base, state: dueOrOverdue, noReply: true, reminded: Boolean(record.reminderSentAt), visible: true };
  }

  // A booked record whose appointment was cancelled or deleted: due again.
  return { ...base, state: dueOrOverdue, visible: true };
}

/** What staff may do from a state. */
export function allowedActions(state: FollowUpState): { close: boolean; book: boolean; invite: boolean; reopen: boolean } {
  switch (state) {
    case 'due':
    case 'overdue':
      return { close: true, book: true, invite: true, reopen: false };
    case 'invited':
      // Staff can still book by phone (the invitation is then dropped) or close it.
      return { close: true, book: true, invite: false, reopen: false };
    case 'closed':
      return { close: false, book: false, invite: false, reopen: true };
    case 'booked':
      return { close: false, book: false, invite: false, reopen: false };
  }
}

/** The invitation reminder is due: one, a day after an unanswered invitation, while it is still open. */
export function inviteReminderDue(record: Pick<FollowUpRecord, 'status' | 'invitedAt' | 'inviteExpiresAt' | 'reminderSentAt'>, now: Date): boolean {
  if (record.status !== 'invited' || record.reminderSentAt || !record.invitedAt || !record.inviteExpiresAt) return false;
  if (record.inviteExpiresAt.getTime() <= now.getTime()) return false;
  return now.getTime() - record.invitedAt.getTime() >= INVITE_REMIND_AFTER_MS;
}

/**
 * The day whose slots the invitation offers: the follow-up date, or today
 * when it has passed, or the next day with a free slot when that day has
 * none (doctor on leave, clinic closed, fully booked). Null: nothing free
 * within the look-ahead.
 */
export function offerDay(days: Array<{ date: string; slots: string[] }>, followUpDate: string, today: string): { date: string; slots: string[]; moved: boolean } | null {
  const from = followUpDate < today ? today : followUpDate;
  const day = days.filter((d) => d.date >= from).sort((a, b) => a.date.localeCompare(b.date)).find((d) => d.slots.length > 0);
  return day ? { date: day.date, slots: day.slots, moved: day.date !== followUpDate } : null;
}

/** WhatsApp interactive lists take at most 10 rows; titles at most 24 characters. */
export const LIST_MAX_ROWS = 10;

export function prettyTime12(t: string): string {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** The slots shown as list rows: spread across the day when there are more than fit. */
export function pickListSlots(slots: string[], max = LIST_MAX_ROWS): string[] {
  if (slots.length <= max) return slots;
  const step = slots.length / max;
  return Array.from({ length: max }, (_, i) => slots[Math.floor(i * step)]);
}
