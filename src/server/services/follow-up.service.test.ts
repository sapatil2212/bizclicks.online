import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/realtime', () => ({ triggerRealtimeEvent: vi.fn() }));

const fake = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('../kernel', async (orig) => ({ ...(await orig<typeof import('../kernel')>()), tenantDb: () => fake.db }));

import { libraryFor } from '@/lib/whatsapp/appointment-template-library';
import { ConflictError, ForbiddenError, ValidationError, type AuthContext, type TenantDb } from '../kernel';
import { deliverAppointmentMessage, type DeliverDeps } from './appointment-notify';
import { bookFollowUp, closeFollowUp, inviteFollowUp, markFollowUpBooked, markFollowUpDeclined, reopenFollowUp, type FollowUpDeps } from './follow-up.service';
import type { WizardState } from './whatsapp-booking-flow';

const NOW = new Date('2026-12-07T06:30:00Z'); // 12:00 IST
const DOC = '11111111-1111-4111-8111-111111111111';
const OTHER_DOC = '22222222-2222-4222-8222-222222222222';
const CONS = '33333333-3333-4333-8333-333333333333';

const admin: AuthContext = { userId: 'u-admin', email: 'a@x.com', role: 'tenant_admin', tenantId: 't1', profileId: 'p1' };
const doctor: AuthContext = { ...admin, userId: 'u-doc', role: 'doctor', doctorId: DOC };

interface Row { [k: string]: unknown }

function consultation(over: Row = {}) {
  return {
    id: CONS,
    tenantId: 't1',
    clinicId: 'clinic-1',
    appointmentId: 'appt-0',
    contactId: 'contact-1',
    doctorId: DOC,
    status: 'completed',
    followUpDate: new Date('2026-12-09T00:00:00Z'),
    contact: { id: 'contact-1', name: 'Kalpesh', phone: '919876543210', email: null, patientProfile: { ageYears: 42, gender: 'male' } },
    doctor: { id: DOC, doctorName: 'Riya Shah' },
    appointment: { id: 'appt-0', patientName: 'Kalpesh Shah', patientAge: '42', detail: { whatsappConsent: true, patientPhone: '919876543210', patientGender: 'male', patientEmail: null, departmentId: null, department: null } },
    followUp: null as Row | null,
    ...over,
  };
}

function setup(cons = consultation()) {
  const state = { cons, followUp: cons.followUp as Row | null, appointments: [] as Row[] };
  const db = {
    consultation: { findFirst: vi.fn(async () => (state.cons ? { ...state.cons, followUp: state.followUp } : null)) },
    appointment: {
      findMany: vi.fn(async () => state.appointments),
      findFirst: vi.fn(async ({ where }: { where: { id: string } }) => (where.id === 'appt-new' ? { contactId: 'contact-1' } : where.id === 'appt-stranger' ? { contactId: 'someone-else' } : null)),
    },
    consultationFollowUp: {
      upsert: vi.fn(async ({ create, update }: { create: Row; update: Row }) => {
        state.followUp = state.followUp ? { ...state.followUp, ...update } : { id: 'fu-1', ...create };
        return state.followUp;
      }),
      findFirst: vi.fn(async () => state.followUp),
      updateMany: vi.fn(async ({ where, data }: { where: Row; data: Row }) => {
        if (!state.followUp || (where.status && state.followUp.status !== where.status)) return { count: 0 };
        state.followUp = { ...state.followUp, ...data };
        return { count: 1 };
      }),
    },
    clinic: { findFirst: vi.fn(async () => ({ clinicName: 'Sunrise Clinic', userId: 'owner' })) },
    profile: { findMany: vi.fn(async () => []) },
  };
  fake.db = db;

  const sent = { lists: [] as unknown[], templates: [] as Array<{ templateName: string; params: string[] }> };
  let windowOpen = true;
  let approved = true;
  const tpl = libraryFor('clinic').find((t) => t.event === 'followup_invite')!;
  const notifyDeps: Partial<DeliverDeps> = {
    windowOpen: async () => windowOpen,
    findTemplates: async (_t, e) => (e === 'followup_invite' && approved ? [{ id: 'tpl', name: tpl.key, language: 'en_US', status: 'Approved', isEnabled: true, version: 1, eventType: e, variables: tpl.variables, bodyText: tpl.bodyText }] : []),
    sendTemplate: async (_t, input) => {
      sent.templates.push(input);
      return { whatsappMessageId: 'wamid.T' };
    },
    claim: async () => ({ id: 'log' }),
    finish: async () => undefined,
    recordInInbox: async () => undefined,
    alertTenant: () => undefined,
    sleep: async () => undefined,
  };
  const saved: Array<{ state: WizardState | null; stage: string }> = [];
  const deps: FollowUpDeps & { conv: { id: string; bookingState: unknown } } = {
    conv: { id: 'conv-1', bookingState: null },
    now: () => NOW,
    availability: vi.fn(async (_db, _doctor, from: string, days: number) =>
      Array.from({ length: days }, (_, i) => {
        const d = new Date(`${from}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() + i);
        const date = d.toISOString().slice(0, 10);
        return { date, slots: date === '2026-12-09' ? ['10:00', '10:30', '17:00'] : [], closedReason: null };
      }),
    ),
    assistantOn: vi.fn(async () => true),
    conversation: async () => deps.conv,
    saveBookingState: vi.fn(async (_t, _c, s, stage) => {
      saved.push({ state: s, stage });
    }),
    deliver: (input) => deliverAppointmentMessage({ ...input, deps: { ...notifyDeps, ...input.deps } }),
    sendList: vi.fn(async (_t, _p, _c, list) => {
      sent.lists.push(list);
      return true;
    }),
    book: vi.fn(async (_db, _ctx, body) => ({ id: 'appt-new', date: body.date, time: body.time, token: 3, ref: 'APT-1' })),
  };
  return {
    db: db as unknown as TenantDb,
    raw: db,
    state,
    deps,
    sent,
    saved,
    closeWindow: () => { windowOpen = false; },
    unapprove: () => { approved = false; },
  };
}

describe('closeFollowUp / reopenFollowUp', () => {
  it('records the reason, who closed it and when; it stays closed', async () => {
    const t = setup();
    await expect(closeFollowUp(t.db, admin, CONS, { reason: 'booked_elsewhere' }, t.deps)).resolves.toEqual({ state: 'closed' });
    expect(t.state.followUp).toMatchObject({ status: 'closed', closedReason: 'booked_elsewhere', closedBy: 'u-admin', closedVia: 'staff', closedAt: NOW });
    await expect(closeFollowUp(t.db, admin, CONS, { reason: 'not_needed' }, t.deps)).rejects.toBeInstanceOf(ConflictError);
    await expect(bookFollowUp(t.db, admin, CONS, { date: '2026-12-09', time: '10:00', notify: true }, t.deps)).rejects.toThrow(/closed/);
  });

  it('"Other" needs a note', async () => {
    const t = setup();
    await expect(closeFollowUp(t.db, admin, CONS, { reason: 'other' }, t.deps)).rejects.toBeInstanceOf(ValidationError);
  });

  it('reopen makes it due again', async () => {
    const t = setup();
    await closeFollowUp(t.db, admin, CONS, { reason: 'not_needed' }, t.deps);
    await expect(reopenFollowUp(t.db, admin, CONS, t.deps)).resolves.toEqual({ state: 'due' });
    expect(t.state.followUp).toMatchObject({ status: 'due', closedBy: null, closedAt: null });
  });

  it('closing an open invitation withdraws it from the chat', async () => {
    const t = setup();
    await inviteFollowUp(t.db, admin, CONS, t.deps);
    t.deps.conv.bookingState = t.saved.at(-1)!.state;
    await closeFollowUp(t.db, admin, CONS, { reason: 'patient_declined' }, t.deps);
    expect(t.saved.at(-1)).toEqual({ state: null, stage: 'idle' });
  });
});

describe('bookFollowUp', () => {
  it('books with the consultation\'s doctor through the board path and marks it booked', async () => {
    const t = setup();
    const res = await bookFollowUp(t.db, admin, CONS, { date: '2026-12-09', time: '10:30', notify: true }, t.deps);
    expect(res).toMatchObject({ state: 'booked', appointment: { id: 'appt-new', token: 3 } });
    expect(t.deps.book).toHaveBeenCalledWith(t.db, admin, expect.objectContaining({ doctorId: DOC, date: '2026-12-09', time: '10:30', name: 'Kalpesh Shah', phone: '919876543210', whatsappConsent: true, complaint: 'Follow-up visit' }));
    expect(t.state.followUp).toMatchObject({ status: 'booked', appointmentId: 'appt-new', bookedVia: 'staff', bookedBy: 'u-admin' });
  });

  it('a slot conflict or leave from the booking engine is passed on, nothing is marked', async () => {
    const t = setup();
    vi.mocked(t.deps.book).mockRejectedValueOnce(new ConflictError('That slot was just taken. Please choose another time.'));
    await expect(bookFollowUp(t.db, admin, CONS, { date: '2026-12-09', time: '10:30', notify: true }, t.deps)).rejects.toThrow(/just taken/);
    expect(t.state.followUp).toBeNull();
  });

  it('no WhatsApp confirmation without consent', async () => {
    const t = setup(consultation({ appointment: { ...consultation().appointment, detail: { ...consultation().appointment.detail, whatsappConsent: false } } }));
    await bookFollowUp(t.db, admin, CONS, { date: '2026-12-09', time: '10:30', notify: true }, t.deps);
    expect(t.deps.book).toHaveBeenCalledWith(t.db, admin, expect.objectContaining({ whatsappConsent: false }));
  });

  it('refuses past dates', async () => {
    const t = setup();
    await expect(bookFollowUp(t.db, admin, CONS, { date: '2026-12-01', time: '10:30', notify: true }, t.deps)).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('doctor scoping', () => {
  it('a doctor acts on their own patients\' follow-ups', async () => {
    const t = setup();
    await expect(bookFollowUp(t.db, doctor, CONS, { date: '2026-12-09', time: '10:00', notify: false }, t.deps)).resolves.toMatchObject({ state: 'booked' });
  });

  it('another doctor\'s follow-up is refused for every action', async () => {
    const t = setup(consultation({ doctorId: OTHER_DOC, doctor: { id: OTHER_DOC, doctorName: 'Someone' } }));
    await expect(closeFollowUp(t.db, doctor, CONS, { reason: 'not_needed' }, t.deps)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(bookFollowUp(t.db, doctor, CONS, { date: '2026-12-09', time: '10:00', notify: false }, t.deps)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(inviteFollowUp(t.db, doctor, CONS, t.deps)).rejects.toBeInstanceOf(ForbiddenError);
    expect(t.deps.book).not.toHaveBeenCalled();
  });

  it('a consultation the doctor-scoped client cannot see is "not found"', async () => {
    const t = setup();
    t.state.cons = null as never;
    await expect(closeFollowUp(t.db, doctor, CONS, { reason: 'not_needed' }, t.deps)).rejects.toThrow(/not found/i);
  });
});

describe('inviteFollowUp', () => {
  it('inside the 24-hour window: sends the free times as a list and hands the chat to the booking assistant', async () => {
    const t = setup();
    const res = await inviteFollowUp(t.db, admin, CONS, t.deps);
    expect(res).toMatchObject({ state: 'invited', channel: 'list', date: '2026-12-09', moved: false, slots: 3 });
    expect(t.sent.lists).toHaveLength(1);
    expect((t.sent.lists[0] as { rows: Array<{ title: string }> }).rows.map((r) => r.title)).toEqual(['10:00 AM', '10:30 AM', '5:00 PM']);
    expect(t.state.followUp).toMatchObject({ status: 'invited', invitedBy: 'u-admin', inviteChannel: 'list' });
    expect(t.saved.at(-1)).toMatchObject({ stage: 'followup_invite', state: { doctorId: DOC, date: '2026-12-09', awaiting: 'time', name: 'Kalpesh Shah', followUp: { id: 'fu-1', pending: false } } });
  });

  it('outside the window: sends the approved template; the times follow the patient\'s reply', async () => {
    const t = setup();
    t.closeWindow();
    const res = await inviteFollowUp(t.db, admin, CONS, t.deps);
    expect(res.channel).toBe('template');
    expect(t.sent.lists).toHaveLength(0);
    expect(t.sent.templates[0]).toMatchObject({ templateName: 'appointment_follow_up_due', params: ['Kalpesh Shah', 'Dr. Riya Shah', 'Sunrise Clinic', expect.stringContaining('9 Dec')] });
    expect(t.saved.at(-1)?.state?.followUp?.pending).toBe(true);
  });

  it('outside the window without an approved template: nothing is sent, nothing changes', async () => {
    const t = setup();
    t.closeWindow();
    t.unapprove();
    await expect(inviteFollowUp(t.db, admin, CONS, t.deps)).rejects.toThrow(/template/);
    expect(t.saved).toHaveLength(0);
    expect(t.state.followUp?.status).toBe('due');
  });

  it('needs WhatsApp consent and a number', async () => {
    const noConsent = setup(consultation({ appointment: { ...consultation().appointment, detail: { ...consultation().appointment.detail, whatsappConsent: false } } }));
    await expect(inviteFollowUp(noConsent.db, admin, CONS, noConsent.deps)).rejects.toThrow(/agreed to WhatsApp/);
    const noPhone = setup(consultation({ contact: { ...consultation().contact, phone: '' }, appointment: { ...consultation().appointment, detail: { ...consultation().appointment.detail, patientPhone: null } } }));
    await expect(inviteFollowUp(noPhone.db, admin, CONS, noPhone.deps)).rejects.toThrow(/no WhatsApp number/);
    expect(noConsent.sent.lists.length + noPhone.sent.lists.length).toBe(0);
  });

  it('needs the WhatsApp assistant to be on (it reads the answer)', async () => {
    const t = setup();
    vi.mocked(t.deps.assistantOn).mockResolvedValueOnce(false);
    await expect(inviteFollowUp(t.db, admin, CONS, t.deps)).rejects.toThrow(/assistant is off/);
  });

  it('offers the next free day when the doctor is on leave on the follow-up date', async () => {
    const t = setup();
    vi.mocked(t.deps.availability).mockResolvedValueOnce([
      { date: '2026-12-09', slots: [], closedReason: 'Doctor is on leave.' },
      { date: '2026-12-10', slots: ['11:00'], closedReason: null },
    ]);
    await expect(inviteFollowUp(t.db, admin, CONS, t.deps)).resolves.toMatchObject({ date: '2026-12-10', moved: true });
  });

  it('never takes over a booking the patient is in the middle of', async () => {
    const t = setup();
    t.deps.conv.bookingState = { flow: 'wizard', updatedAt: NOW.getTime() - 60_000, invalid: 0, lang: 'en', awaiting: 'date' };
    await expect(inviteFollowUp(t.db, admin, CONS, t.deps)).rejects.toThrow(/booking an appointment on WhatsApp right now/);
  });

  it('cannot invite twice while waiting for the patient', async () => {
    const t = setup();
    await inviteFollowUp(t.db, admin, CONS, t.deps);
    await expect(inviteFollowUp(t.db, admin, CONS, t.deps)).rejects.toBeInstanceOf(ConflictError);
  });
});

describe('answers from WhatsApp', () => {
  beforeEach(() => vi.clearAllMocks());

  it('marks the follow-up booked by the patient\'s own appointment', async () => {
    const t = setup();
    t.state.followUp = { id: 'fu-1', contactId: 'contact-1', status: 'invited' };
    await expect(markFollowUpBooked('t1', 'fu-1', 'appt-new', NOW)).resolves.toBe(true);
    expect(t.state.followUp).toMatchObject({ status: 'booked', appointmentId: 'appt-new', bookedVia: 'whatsapp' });
  });

  it('ignores another contact\'s appointment and a closed follow-up', async () => {
    const t = setup();
    t.state.followUp = { id: 'fu-1', contactId: 'contact-1', status: 'invited' };
    await expect(markFollowUpBooked('t1', 'fu-1', 'appt-stranger', NOW)).resolves.toBe(false);
    t.state.followUp = { id: 'fu-1', contactId: 'contact-1', status: 'closed' };
    await expect(markFollowUpBooked('t1', 'fu-1', 'appt-new', NOW)).resolves.toBe(false);
  });

  it('a "no" from the patient closes it as declined on WhatsApp', async () => {
    const t = setup();
    t.state.followUp = { id: 'fu-1', contactId: 'contact-1', status: 'invited' };
    await expect(markFollowUpDeclined('t1', 'fu-1', NOW)).resolves.toBe(true);
    expect(t.state.followUp).toMatchObject({ status: 'closed', closedReason: 'patient_declined', closedVia: 'whatsapp' });
  });
});
