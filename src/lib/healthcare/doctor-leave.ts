/**
 * Doctor-leave rules that need no database: date ranges, the entries a leave
 * puts in `Doctor.dateExceptions`, and what cancelling a leave does to each
 * appointment. Shared by the service, the UI and the unit tests.
 */

import { blockingExceptions } from './exceptions';

export const MAX_LEAVE_DAYS = 90;

export const LEAVE_KINDS = ['emergency', 'planned'] as const;
export type LeaveKind = (typeof LEAVE_KINDS)[number];

/** What became of an appointment a leave affected. */
export const LEAVE_OUTCOMES = ['cancelled', 'reinstated', 'rebooked', 'slot_taken', 'blocked', 'past', 'changed'] as const;
export type LeaveOutcome = (typeof LEAVE_OUTCOMES)[number];

/** Whether the patient was told on WhatsApp. `none` = there was nothing to say yet. */
export const NOTICE_STATES = ['none', 'off', 'pending', 'sent', 'failed', 'no_template', 'no_consent'] as const;
export type NoticeState = (typeof NOTICE_STATES)[number];

/** Notices worth another try. */
export const RETRYABLE: readonly NoticeState[] = ['failed', 'no_template'];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function isDate(v: unknown): v is string {
  if (typeof v !== 'string' || !DATE_RE.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(v);
}

/** Every date from `start` to `end` inclusive; empty when the range is backwards or invalid. */
export function eachDate(start: string, end: string): string[] {
  if (!isDate(start) || !isDate(end)) return [];
  const out: string[] = [];
  const last = Date.parse(`${end}T00:00:00Z`);
  for (let t = Date.parse(`${start}T00:00:00Z`); t <= last && out.length <= 366; t += DAY_MS) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

/** The problem with a leave's dates, or null when they are fine. */
export function leaveDatesProblem(input: {
  startDate: string;
  endDate: string;
  today: string;
  /** Editing: a start already in the past may stay. */
  currentStart?: string;
}): string | null {
  const { startDate, endDate, today, currentStart } = input;
  if (!isDate(startDate) || !isDate(endDate)) return 'Choose a valid start and end date.';
  if (endDate < startDate) return 'The last day cannot be before the first day.';
  if (startDate < today && startDate !== currentStart) return 'A leave cannot start in the past.';
  if (endDate < today) return 'A leave cannot end in the past.';
  if (eachDate(startDate, endDate).length > MAX_LEAVE_DAYS) return `A leave can be at most ${MAX_LEAVE_DAYS} days.`;
  return null;
}

export type LeavePhase = 'upcoming' | 'ongoing' | 'ended' | 'cancelled';

export function leavePhase(leave: { status: string; startDate: string; endDate: string }, today: string): LeavePhase {
  if (leave.status === 'cancelled') return 'cancelled';
  if (leave.endDate < today) return 'ended';
  return leave.startDate > today ? 'upcoming' : 'ongoing';
}

// ── Doctor.dateExceptions ────────────────────────────────────────────

/**
 * The reason stored next to the date. Deliberately generic: patients (booking
 * page, AI assistant, closure notices) can be shown it, and the real reason
 * of an emergency is the doctor's business.
 */
export const PUBLIC_LEAVE_REASON = 'On leave';

type Entry = Record<string, unknown>;

/** Stored JSON (array, or the older `{ date: reason }` map) as a list of entries. */
export function readExceptions(value: unknown): Entry[] {
  if (Array.isArray(value)) return value.filter((e): e is Entry => Boolean(e) && typeof e === 'object' && !Array.isArray(e));
  return blockingExceptions(value).map((e) => ({ date: e.date, is_available: false, reason: e.reason }));
}

/** The DoctorLeave that owns an entry (`leave_id`), if any. */
const leaveIdOf = (e: Entry): string | null => (typeof e.leave_id === 'string' && e.leave_id ? e.leave_id : null);
const byDate = (a: Entry, b: Entry) => String(a.date).localeCompare(String(b.date));

/** Replaces a leave's entries with `dates` (none to remove it), keeping everything else. */
export function setLeaveDates(value: unknown, leaveId: string, dates: readonly string[]): Entry[] {
  const others = readExceptions(value).filter((e) => leaveIdOf(e) !== leaveId);
  const own = dates.map((date) => ({ date, is_available: false, reason: PUBLIC_LEAVE_REASON, leave_id: leaveId }));
  return [...others, ...own].sort(byDate);
}

/** Removes one date the admin added on the doctor's profile (leave-owned entries stay). */
export function removeProfileDate(value: unknown, date: string): Entry[] {
  return readExceptions(value).filter((e) => leaveIdOf(e) !== null || e.date !== date);
}

/**
 * The doctor form saves its whole list of leave dates. Dates an active
 * DoctorLeave owns are kept whatever the form sent, so editing a profile can
 * never silently end an emergency leave.
 */
export function mergeProfileDates(current: unknown, fromForm: ReadonlyArray<{ date: string; reason?: string | null }>, activeLeaveIds: ReadonlySet<string>): Entry[] {
  const owned = readExceptions(current).filter((e) => activeLeaveIds.has(leaveIdOf(e) ?? ''));
  const ownedDates = new Set(owned.map((e) => e.date));
  const profile = new Map<string, Entry>();
  for (const l of fromForm) {
    if (!ownedDates.has(l.date)) profile.set(l.date, { date: l.date, is_available: false, reason: l.reason || PUBLIC_LEAVE_REASON });
  }
  return [...owned, ...profile.values()].sort(byDate);
}

/** Blocked dates for the directory: one row per date, saying which leave owns it (if any). */
export function listBlockedDates(value: unknown): Array<{ date: string; reason: string; leaveId: string | null }> {
  const out = new Map<string, { date: string; reason: string; leaveId: string | null }>();
  for (const e of readExceptions(value)) {
    const [blocked] = blockingExceptions([e]);
    if (!blocked) continue;
    const leaveId = leaveIdOf(e);
    if (!out.has(blocked.date) || leaveId) out.set(blocked.date, { ...blocked, leaveId });
  }
  return [...out.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Dates blocked by something other than this leave (clinic holiday, profile date, another leave). */
export function otherwiseBlocked(doctorExceptions: unknown, clinicExceptions: unknown, leaveId: string): Set<string> {
  const doctor = blockingExceptions(readExceptions(doctorExceptions).filter((e) => leaveIdOf(e) !== leaveId));
  return new Set([...doctor, ...blockingExceptions(clinicExceptions)].map((e) => e.date));
}

// ── reinstating ──────────────────────────────────────────────────────

const sameName = (a?: string | null, b?: string | null) => !a?.trim() || !b?.trim() || a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Why an appointment must stay as it is when its doctor's leave is cancelled,
 * or null when it can go back. (Whether the slot is still free is checked
 * against the database when it is put back.)
 */
export function reinstateBlocker(input: {
  status: string;
  /** The real instant of the appointment. */
  at: Date;
  now: Date;
  date: string;
  blockedDates: ReadonlySet<string>;
  patientName?: string | null;
  /** The contact's other live appointments, booked since the leave began. */
  laterBookings: ReadonlyArray<{ patientName?: string | null }>;
}): 'changed' | 'past' | 'blocked' | 'rebooked' | null {
  if (input.status !== 'cancelled') return 'changed';
  if (input.at.getTime() <= input.now.getTime()) return 'past';
  if (input.blockedDates.has(input.date)) return 'blocked';
  // One phone can book for a whole family: only this patient's own rebooking counts.
  if (input.laterBookings.some((b) => sameName(b.patientName, input.patientName))) return 'rebooked';
  return null;
}
