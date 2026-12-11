import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * An in-memory stand-in for the tenant client with just the tables leaves
 * touch, so the whole flow (leave → cancel → message → reinstate) runs for
 * real, with only Meta replaced.
 */
interface Appt { id: string; clinicId: string; contactId: string; doctorId: string; appointmentDate: Date; appointmentTime: string; status: string; patientName: string | null; remindersSent: unknown; createdAt: Date; updatedAt: Date; consultation: { status: string } | null; consent: boolean; phone: string | null }
interface Row { id: string; tenantId: string; leaveId: string; appointmentId: string; outcome: string; leaveNotice: string; leaveError: string | null; leaveNoticeAt: Date | null; leaveAttempts: number; restoreNotice: string; restoreError: string | null; restoreNoticeAt: Date | null; restoreAttempts: number; updatedAt: Date }

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('../kernel', async (original) => ({ ...(await original<typeof import('../kernel')>()), tenantDb: () => state.db }));
vi.mock('@/lib/realtime', () => ({ triggerRealtimeEvent: vi.fn() }));
vi.mock('./booking-slug', () => ({ bookingSlugFor: async () => 'sunrise', isUuid: () => false }));

import type { AuthContext, TenantDb } from '../kernel';
import { cancelLeave, createLeave, deliverLeaveMessages, previewLeave, releaseProfileDate, resendLeaveMessages, updateLeave, type LeaveDeps } from './doctor-leave.service';
import type { DeliverInput, DeliverResult } from './appointment-notify';

const DOC = 'doc-1';
const admin: AuthContext = { userId: 'admin-1', email: 'o@c.com', role: 'tenant_admin', tenantId: 'tenant-1', profileId: 'p1' };
const NOW = new Date('2026-12-11T04:00:00Z'); // 09:30 in Asia/Kolkata
const day = (d: string) => new Date(`${d}T00:00:00.000Z`);

/* eslint-disable @typescript-eslint/no-explicit-any */
type Where = Record<string, any>;

function matches(value: any, cond: any): boolean {
  if (cond === undefined) return true;
  if (cond === null || typeof cond !== 'object' || cond instanceof Date) return cond instanceof Date ? value?.getTime() === cond.getTime() : value === cond;
  const t = (v: any) => (v instanceof Date ? v.getTime() : v);
  if ('in' in cond && !cond.in.some((x: any) => t(x) === t(value))) return false;
  if ('notIn' in cond && cond.notIn.includes(value)) return false;
  if ('not' in cond && t(value) === t(cond.not)) return false;
  if ('lte' in cond && !(t(value) <= t(cond.lte))) return false;
  if ('gte' in cond && !(t(value) >= t(cond.gte))) return false;
  if ('gt' in cond && !(t(value) > t(cond.gt))) return false;
  if ('lt' in cond && !(t(value) < t(cond.lt))) return false;
  if ('is' in cond) return cond.is === null ? value == null : value != null && Object.entries(cond.is).every(([k, c]) => matches(value[k], c));
  return true;
}
const hits = (row: any, where: Where = {}): boolean =>
  Object.entries(where).every(([k, c]) => {
    if (k === 'OR') return (c as Where[]).some((w) => hits(row, w));
    if (k === 'appointment') return hits(row.appointment, c as Where);
    if (k === 'clinic') return true;
    return matches(row[k], c);
  });

function world() {
  const appts: Appt[] = [];
  const rows: Row[] = [];
  const leaves: any[] = [];
  const doctor = { id: DOC, doctorName: 'Priya Sharma', clinicId: 'clinic-1', dateExceptions: [] as unknown, clinic: { clinicName: 'Sunrise Clinic', dateExceptions: [] as unknown } };
  let seq = 0;

  const book = (date: string, time: string, extra: Partial<Appt> = {}) => {
    const n = ++seq;
    const a: Appt = { id: `a${n}`, clinicId: 'clinic-1', contactId: `c${n}`, doctorId: DOC, appointmentDate: day(date), appointmentTime: time, status: 'scheduled', patientName: `Patient ${n}`, remindersSent: { token: n }, createdAt: new Date('2026-12-01T00:00:00Z'), updatedAt: new Date('2026-12-01T00:00:00Z'), consultation: null, consent: true, phone: `91987654321${n}`, ...extra };
    appts.push(a);
    return a;
  };
  const view = (a: Appt) => ({ ...a, contact: { name: a.patientName, phone: a.phone }, doctor: { doctorName: doctor.doctorName, specialization: null }, detail: { appointmentRef: `REF-${a.id}`, patientPhone: null, whatsappConsent: a.consent, department: null } });
  const rowView = (r: Row) => ({ ...r, appointment: view(appts.find((a) => a.id === r.appointmentId)!) });
  const update = (list: any[], where: Where, data: any, mapped: (x: any) => any = (x) => x) => {
    const found = list.filter((x) => hits(mapped(x), where));
    for (const x of found) Object.assign(x, data, 'updatedAt' in x ? { updatedAt: NOW } : {});
    return { count: found.length };
  };

  const db: any = {
    $transaction: async (fn: (tx: any) => unknown) => fn(db),
    clinic: { findFirst: async () => ({ id: 'clinic-1', clinicName: doctor.clinic.clinicName, dateExceptions: doctor.clinic.dateExceptions }) },
    doctor: {
      findFirst: async ({ where }: any) => (where.id === DOC ? { ...doctor } : null),
      updateMany: async ({ data }: any) => { Object.assign(doctor, data); return { count: 1 }; },
    },
    appointment: {
      findMany: async ({ where }: any) => appts.filter((a) => hits(a, where)).map(view),
      findFirst: async ({ where }: any) => { const a = appts.find((x) => hits(x, where)); return a ? view(a) : null; },
      updateMany: async ({ where, data }: any) => update(appts, where, data),
    },
    doctorLeave: {
      create: async ({ data }: any) => { const l = { id: `L${leaves.length + 1}`, status: 'active', cancelledAt: null, createdAt: NOW, ...data }; leaves.push(l); return { ...l }; },
      findFirst: async ({ where, include }: any) => { const l = leaves.find((x) => hits(x, where)); return l ? { ...l, ...(include ? { appointments: rows.filter((r) => r.leaveId === l.id).map(rowView) } : {}) } : null; },
      updateMany: async ({ where, data }: any) => update(leaves, where, data),
    },
    doctorLeaveAppointment: {
      findMany: async ({ where }: any) => rows.filter((r) => hits(rowView(r), where)).map(rowView),
      updateMany: async ({ where, data }: any) => update(rows, where, data, rowView),
      createMany: async ({ data }: any) => {
        for (const d of data) if (!rows.some((r) => r.leaveId === d.leaveId && r.appointmentId === d.appointmentId)) rows.push({ id: `r${rows.length + 1}`, tenantId: 'tenant-1', leaveError: null, leaveNoticeAt: null, leaveAttempts: 0, restoreNotice: 'none', restoreError: null, restoreNoticeAt: null, restoreAttempts: 0, updatedAt: NOW, ...d });
        return { count: data.length };
      },
    },
  };
  return { db: db as TenantDb, appts, rows, leaves, doctor, book };
}

let w: ReturnType<typeof world>;
let sent: DeliverInput[];
let reply: (i: DeliverInput) => DeliverResult;
let jobs: Promise<unknown>[];
let now: Date;
let deps: LeaveDeps;
const settle = async () => { while (jobs.length) await jobs.shift(); };

beforeEach(() => {
  w = world();
  state.db = w.db;
  sent = [];
  jobs = [];
  now = NOW;
  reply = () => ({ status: 'sent', channel: 'template' });
  deps = {
    now: () => now,
    deliver: (async (i: DeliverInput) => { sent.push(i); return reply(i); }) as LeaveDeps['deliver'],
    background: (job) => { jobs.push(job()); },
  };
});

const add = (startDate: string, endDate = startDate, extra: object = {}) => createLeave(w.db, admin, DOC, { startDate, endDate, kind: 'emergency', notify: true, ...extra }, deps);

describe('adding an emergency leave', () => {
  it('cancels what is booked, blocks the dates and tells each patient once', async () => {
    const a = w.book('2026-12-12', '10:00');
    const b = w.book('2026-12-13', '11:00');
    const other = w.book('2026-12-15', '10:00');
    const leave = await add('2026-12-12', '2026-12-13', { reason: 'Surgery' });
    await settle();

    expect([a.status, b.status, other.status]).toEqual(['cancelled', 'cancelled', 'scheduled']);
    expect(leave.counts.affected).toBe(2);
    expect((w.doctor.dateExceptions as any[]).map((e) => e.date)).toEqual(['2026-12-12', '2026-12-13']);
    expect(sent.map((s) => [s.event, s.appointmentId])).toEqual([['doctor_leave', a.id], ['doctor_leave', b.id]]);
    expect(sent[0].values).toMatchObject({ doctor_name: 'Dr. Priya Sharma', business_name: 'Sunrise Clinic', appointment_ref: `REF-${a.id}` });
    expect(w.rows.every((r) => r.leaveNotice === 'sent')).toBe(true);
  });

  it('never tells patients, or stores where they can see it, why the doctor is away', async () => {
    w.book('2026-12-12', '10:00');
    await add('2026-12-12', '2026-12-12', { reason: 'Chemotherapy' });
    await settle();
    expect(JSON.stringify(sent)).not.toContain('Chemotherapy');
    expect(JSON.stringify(w.doctor.dateExceptions)).not.toContain('Chemotherapy');
  });

  it('leaves a patient already with the doctor alone', async () => {
    const seen = w.book('2026-12-11', '09:00', { consultation: { status: 'in_progress' } });
    const waiting = w.book('2026-12-11', '10:00');
    await add('2026-12-11');
    expect([seen.status, waiting.status]).toEqual(['scheduled', 'cancelled']);
  });

  it('can stay silent', async () => {
    w.book('2026-12-12', '10:00');
    await add('2026-12-12', '2026-12-12', { notify: false });
    await settle();
    expect(sent).toHaveLength(0);
    expect(w.rows[0].leaveNotice).toBe('off');
  });

  it('catches a booking that slipped in while the leave was being saved', async () => {
    deps.background = (job) => { w.book('2026-12-12', '12:00'); jobs.push(job()); };
    await add('2026-12-12');
    await settle();
    expect(w.appts[0].status).toBe('cancelled');
    expect(sent).toHaveLength(1);
  });

  it('refuses past dates, overlaps and anyone but the admin', async () => {
    await expect(add('2026-12-10')).rejects.toThrow(/past/);
    await add('2026-12-12', '2026-12-14');
    await expect(add('2026-12-14', '2026-12-16')).rejects.toThrow(/already on leave/);
    for (const role of ['clinic_staff', 'doctor', 'agent']) await expect(createLeave(w.db, { ...admin, role }, DOC, { startDate: '2026-12-20', endDate: '2026-12-20', kind: 'emergency', notify: true }, deps)).rejects.toThrow(/clinic admin/);
  });

  it('previews without changing anything', async () => {
    const a = w.book('2026-12-12', '10:00');
    w.book('2026-12-12', '11:00', { consent: false });
    const p = await previewLeave(w.db, admin, DOC, { startDate: '2026-12-12', endDate: '2026-12-12' }, deps);
    expect(p).toMatchObject({ total: 2, messageable: 1 });
    expect(a.status).toBe('scheduled');
  });
});

describe('cancelling a leave', () => {
  it('reinstates at the original time, opens the dates and tells the patients', async () => {
    const a = w.book('2026-12-12', '10:00');
    const leave = await add('2026-12-12');
    await settle();
    sent = [];
    const after = await cancelLeave(w.db, admin, leave.id, { notify: true }, deps);
    await settle();

    expect(a.status).toBe('scheduled');
    expect(a.appointmentTime).toBe('10:00');
    expect(w.doctor.dateExceptions).toEqual([]);
    expect(after).toMatchObject({ status: 'cancelled', counts: { reinstated: 1 } });
    expect(sent.map((s) => s.event)).toEqual(['leave_reinstated']);
    expect(w.rows[0].restoreNotice).toBe('sent');
  });

  it('works once: a second click changes and sends nothing', async () => {
    w.book('2026-12-12', '10:00');
    const leave = await add('2026-12-12');
    await settle();
    sent = [];
    await cancelLeave(w.db, admin, leave.id, { notify: true }, deps);
    await expect(cancelLeave(w.db, admin, leave.id, { notify: true }, deps)).rejects.toThrow(/already cancelled/);
    await settle();
    expect(sent).toHaveLength(1);
  });

  it('does not double-book: rebooked patients, taken slots and past times stay cancelled', async () => {
    const past = w.book('2026-12-11', '10:00');
    const rebooked = w.book('2026-12-12', '10:00', { patientName: 'Ravi' });
    const taken = w.book('2026-12-12', '11:00');
    const fine = w.book('2026-12-12', '12:00');
    const leave = await add('2026-12-11', '2026-12-12');
    await settle();
    w.book('2026-12-20', '10:00', { contactId: rebooked.contactId, patientName: 'Ravi', createdAt: new Date(NOW.getTime() + 60_000) });
    w.book('2026-12-12', '11:00', { contactId: 'someone-else' });
    sent = [];
    now = new Date('2026-12-11T08:00:00Z'); // 13:30 local
    await cancelLeave(w.db, admin, leave.id, { notify: true }, deps);
    await settle();

    expect([past.status, rebooked.status, taken.status, fine.status]).toEqual(['cancelled', 'cancelled', 'cancelled', 'scheduled']);
    const outcome = (id: string) => w.rows.find((r) => r.appointmentId === id)!.outcome;
    expect([outcome(past.id), outcome(rebooked.id), outcome(taken.id), outcome(fine.id)]).toEqual(['past', 'rebooked', 'slot_taken', 'reinstated']);
    expect(sent.map((s) => s.appointmentId)).toEqual([fine.id]);
  });

  it('keeps an appointment cancelled when the clinic itself is closed that day', async () => {
    const a = w.book('2026-12-25', '10:00');
    const leave = await add('2026-12-25');
    w.doctor.clinic.dateExceptions = [{ date: '2026-12-25', is_closed: true, reason: 'Christmas' }];
    await settle();
    await cancelLeave(w.db, admin, leave.id, { notify: true }, deps);
    expect(a.status).toBe('cancelled');
    expect(w.rows[0].outcome).toBe('blocked');
  });

  it('opens the doctor’s dates even if reinstating fails half-way', async () => {
    w.book('2026-12-12', '10:00');
    const leave = await add('2026-12-12');
    await settle();
    (w.db as any).doctorLeaveAppointment.findMany = async () => { throw new Error('connection lost'); };
    await expect(cancelLeave(w.db, admin, leave.id, { notify: true }, deps)).rejects.toThrow('connection lost');
    expect(w.doctor.dateExceptions).toEqual([]);
  });

  it('sends neither message to a patient who was never told about the leave', async () => {
    w.book('2026-12-12', '10:00');
    deps.background = () => undefined; // the process stopped before sending
    const leave = await add('2026-12-12');
    deps.background = (job) => { jobs.push(job()); };
    await cancelLeave(w.db, admin, leave.id, { notify: true }, deps);
    await settle();
    expect(w.appts[0].status).toBe('scheduled');
    expect(sent).toHaveLength(0);
  });
});

describe('changing a leave', () => {
  it('reinstates days it no longer covers and cancels new ones', async () => {
    const first = w.book('2026-12-12', '10:00');
    const last = w.book('2026-12-14', '10:00');
    const leave = await add('2026-12-12', '2026-12-13');
    await settle();
    sent = [];
    await updateLeave(w.db, admin, leave.id, { startDate: '2026-12-13', endDate: '2026-12-14', notify: true }, deps);
    await settle();
    expect([first.status, last.status]).toEqual(['scheduled', 'cancelled']);
    expect((w.doctor.dateExceptions as any[]).map((e) => e.date)).toEqual(['2026-12-13', '2026-12-14']);
    expect(sent.map((s) => s.event).sort()).toEqual(['doctor_leave', 'leave_reinstated']);
  });

  it('can take back a day it gave up, with a fresh message', async () => {
    const a = w.book('2026-12-13', '10:00');
    const leave = await add('2026-12-12', '2026-12-13');
    await settle();
    await updateLeave(w.db, admin, leave.id, { startDate: '2026-12-12', endDate: '2026-12-12', notify: true }, deps);
    await settle();
    expect(a.status).toBe('scheduled');
    await updateLeave(w.db, admin, leave.id, { startDate: '2026-12-12', endDate: '2026-12-13', notify: true }, deps);
    await settle();
    expect(a.status).toBe('cancelled');
    expect(w.rows).toHaveLength(1);
    expect(new Set(sent.map((s) => s.eventKey)).size).toBe(sent.length);
  });
});

describe('messages', () => {
  it('records why a patient could not be reached, and resends only those', async () => {
    w.book('2026-12-12', '10:00');
    w.book('2026-12-12', '11:00');
    w.book('2026-12-12', '12:00', { consent: false });
    reply = (i) => (i.appointmentId === 'a1' ? { status: 'blocked_no_template', channel: 'none' } : i.consent ? { status: 'sent', channel: 'text' } : { status: 'skipped_no_consent', channel: 'none' });
    const leave = await add('2026-12-12');
    await settle();
    expect(w.rows.map((r) => r.leaveNotice)).toEqual(['no_template', 'sent', 'no_consent']);

    sent = [];
    reply = () => ({ status: 'sent', channel: 'template' });
    const res = await resendLeaveMessages(w.db, admin, leave.id, deps);
    await settle();
    expect(res.queued).toBe(1);
    expect(sent.map((s) => [s.appointmentId, s.eventKey])).toEqual([['a1', `leave@${leave.id}#2`]]);
    expect(w.rows.map((r) => r.leaveNotice)).toEqual(['sent', 'sent', 'no_consent']);
  });

  it('survives a message that throws, and carries on', async () => {
    w.book('2026-12-12', '10:00');
    w.book('2026-12-12', '11:00');
    const ok = deps.deliver;
    deps.deliver = (async (i: DeliverInput) => { if (i.appointmentId === 'a1') throw new Error('boom'); return ok(i); }) as LeaveDeps['deliver'];
    await add('2026-12-12');
    await settle();
    expect(w.rows.map((r) => [r.leaveNotice, r.leaveError])).toEqual([['failed', 'boom'], ['sent', null]]);
  });

  it('two runs at once never message a patient twice', async () => {
    w.book('2026-12-12', '10:00');
    deps.background = () => undefined;
    const leave = await add('2026-12-12');
    await Promise.all([deliverLeaveMessages('tenant-1', leave.id, 'leave', deps), deliverLeaveMessages('tenant-1', leave.id, 'leave', deps)]);
    expect(sent).toHaveLength(1);
  });
});

describe('an off-day typed on the doctor’s profile', () => {
  it('can be cancelled too, reinstating what the closure notice cancelled', async () => {
    w.doctor.dateExceptions = [{ date: '2026-12-12', is_available: false, reason: 'Conference' }];
    const byClosure = w.book('2026-12-12', '10:00', { status: 'cancelled', remindersSent: { token: 1, closureNotified: 'x', closureReason: 'Conference' } });
    const byPatient = w.book('2026-12-12', '11:00', { status: 'cancelled' });
    await releaseProfileDate(w.db, admin, DOC, { date: '2026-12-12', notify: true }, deps);
    await settle();
    expect([byClosure.status, byPatient.status]).toEqual(['scheduled', 'cancelled']);
    expect(byClosure.remindersSent).toEqual({ token: 1 });
    expect(w.doctor.dateExceptions).toEqual([]);
    expect(sent.map((s) => s.event)).toEqual(['leave_reinstated']);
  });
});
