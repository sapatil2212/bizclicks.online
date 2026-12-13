import { describe, expect, it } from 'vitest';

import { libraryFor, libraryVersionFor, lintUtilityBody, mapVariables, readUrlButtons, VERTICALS } from '@/lib/whatsapp/appointment-template-library';
import { dueStep, eventForStep, localHour, messageFor, NO_SHOW_GRACE_MS, NO_SHOW_LATEST_MS } from './appointment-lifecycle';
import { appointmentValues, deliverAppointmentMessage, templateComponents, type DeliverDeps } from './appointment-notify';
import { readReminderSettings, reminderSettingsSchema } from './utility-template.service';

const MIN = 60_000;
const H = 60 * MIN;

// 10:30 IST on 20 Nov 2026 = 05:00 UTC.
const at = new Date('2026-11-20T05:00:00Z');
const base = {
  status: 'scheduled',
  at,
  createdAt: new Date('2026-11-18T05:00:00Z'),
  updatedAt: new Date('2026-11-18T05:00:00Z'),
  sent: { confirmation: 'x', r_1h: 'x' } as Record<string, unknown>,
};
const optIn = { no_show: true, no_show_auto: true };
const after = (ms: number) => new Date(at.getTime() + ms);

describe('missed appointment follow-up: when it is due', () => {
  it('is never sent automatically unless the clinic opted in', () => {
    expect(dueStep({ ...base, now: after(4 * H) })).toBeNull();
    expect(dueStep({ ...base, now: after(4 * H), reminders: { no_show_auto: true, no_show: false } })).toBeNull();
    expect(dueStep({ ...base, now: after(4 * H), reminders: optIn })).toBe('no_show');
    expect(eventForStep('no_show')).toBe('no_show');
  });

  it('waits for the grace period after the slot, and stops once it is too late', () => {
    const step = (ms: number) => dueStep({ ...base, now: after(ms), reminders: optIn });
    expect(step(10 * MIN)).toBeNull();
    expect(step(NO_SHOW_GRACE_MS - MIN)).toBeNull();
    expect(step(NO_SHOW_GRACE_MS)).toBe('no_show'); // 13:30 IST
    expect(step(NO_SHOW_LATEST_MS - 12 * H)).toBe('no_show'); // 18:30 IST
    expect(step(NO_SHOW_LATEST_MS)).toBeNull();
  });

  it('only messages during the day (clinic time zone)', () => {
    // 19:00 IST slot: +3h is 22:00 → held; next morning 09:30 IST (+14.5h) → sent.
    const evening = new Date('2026-11-20T13:30:00Z');
    const step = (ms: number) => dueStep({ ...base, at: evening, now: new Date(evening.getTime() + ms), reminders: optIn });
    expect(localHour(new Date(evening.getTime() + 3 * H))).toBe(22);
    expect(step(3 * H)).toBeNull();
    expect(step(14.5 * H)).toBe('no_show');
  });

  it('is skipped when the patient was seen or already told', () => {
    expect(dueStep({ ...base, now: after(4 * H), reminders: optIn, consultationStarted: true })).toBeNull();
    expect(dueStep({ ...base, sent: { ...base.sent, no_show: 'x' }, now: after(4 * H), reminders: optIn })).toBeNull();
    expect(dueStep({ ...base, status: 'cancelled', now: after(4 * H), reminders: optIn })).toBeNull();
    expect(dueStep({ ...base, status: 'completed', updatedAt: after(H), sent: { completed: 'x' }, now: after(4 * H), reminders: optIn })).toBeNull();
  });

  it('follows a visit marked no-show once, unless the clinic switched it off', () => {
    const marked = { ...base, status: 'no_show', updatedAt: after(H), now: after(2 * H) };
    expect(dueStep(marked)).toBe('no_show');
    expect(dueStep({ ...marked, sent: { no_show: 'x' } })).toBeNull();
    expect(dueStep({ ...marked, reminders: { no_show: false } })).toBeNull();
    expect(dueStep({ ...marked, now: after(80 * H) })).toBeNull();
  });
});

describe('missed appointment follow-up: the message', () => {
  const input = { patient: 'Rakesh Kumar', clinic: 'BrightSmile Dental Clinic', doctor: 'Rao', date: new Date('2026-11-20T00:00:00Z'), time: '16:30', token: 16 };

  it('is warm, names the patient and the clinic, and links to the booking page', () => {
    const text = messageFor('no_show', { ...input, link: 'https://app.example.in/book/brightsmile-dental' });
    expect(text).toContain('Hello Rakesh ji');
    expect(text).toContain('BrightSmile Dental Clinic');
    expect(text).toContain('Dr. Rao');
    expect(text).toContain('4:30 PM');
    expect(text).toContain('https://app.example.in/book/brightsmile-dental');
    expect(text).toMatch(/hope everything is all right/i);
    expect(text).not.toMatch(/failed to|you did not|penalt|fee/i);
  });

  it('asks the patient to reply when there is no booking link', () => {
    const text = messageFor('no_show', { ...input, doctor: null, link: '' });
    expect(text).toContain('reply to this message');
    expect(text).not.toContain('http');
    expect(text).not.toContain('with Dr');
  });
});

describe('missed appointment template', () => {
  const tpl = libraryFor('dental').find((t) => t.event === 'no_show')!;

  it.each(VERTICALS)('%s: passes the utility checks and has a "Book again" button', (v) => {
    const t = libraryFor(v).find((x) => x.event === 'no_show')!;
    expect(t.key).toBe('appointment_missed');
    expect(lintUtilityBody(t.bodyText, t.variables)).toEqual([]);
    expect(t.bodyText).not.toMatch(/https?:/);
    expect(t.buttons).toEqual([expect.objectContaining({ type: 'URL', text: 'Book again', path: '/book/{{1}}', source: 'booking_slug' })]);
  });

  it('is a new library version, so clinics are offered the new wording', () => {
    expect(tpl.version).toBe(2);
    expect(libraryVersionFor('no_show')).toBe(2);
    expect(readUrlButtons(JSON.parse(JSON.stringify(tpl.buttons)))).toEqual(tpl.buttons);
  });

  it('fills name, clinic, date and time, and the button with the booking slug', () => {
    const values = appointmentValues({ patientName: 'Rakesh Kumar', businessName: 'BrightSmile Dental Clinic', date: '2026-11-20', time: '16:30', bookingSlug: 'brightsmile-dental' });
    const params = mapVariables(tpl.variables, values);
    expect(params).toEqual(['Rakesh Kumar', 'BrightSmile Dental Clinic', 'Fri, 20 Nov, 2026', '4:30 PM']);
    expect(templateComponents(params, tpl.buttons, values)).toEqual({
      components: [
        { type: 'body', parameters: params.map((text) => ({ type: 'text', text })) },
        { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: 'brightsmile-dental' }] },
      ],
      note: '\n\n[Book again]',
    });
    expect(templateComponents(params, tpl.buttons, { ...values, booking_slug: undefined })).toEqual({ error: 'The "Book again" button has no link for this appointment.' });
  });
});

describe('missed appointment follow-up: delivery', () => {
  const approved = {
    id: 't1',
    name: 'appointment_missed_v2',
    language: 'en_US',
    status: 'Approved',
    isEnabled: true,
    version: 2,
    eventType: 'no_show',
    variables: libraryFor('dental').find((t) => t.event === 'no_show')!.variables,
    bodyText: libraryFor('dental').find((t) => t.event === 'no_show')!.bodyText,
    buttons: libraryFor('dental').find((t) => t.event === 'no_show')!.buttons,
  };

  function deps(over: Partial<DeliverDeps> = {}) {
    const claimed = new Set<string>();
    const calls = { text: 0, template: [] as Array<{ templateName: string; components?: unknown }>, finished: [] as Array<Record<string, unknown>> };
    const d: Partial<DeliverDeps> = {
      claim: async (i) => (claimed.has(i.eventKey) ? null : (claimed.add(i.eventKey), { id: `log-${claimed.size}` })),
      finish: async (_id, data) => void calls.finished.push(data),
      windowOpen: async () => false,
      sendText: async () => ((calls.text += 1), true),
      findTemplates: async (_t, e) => (e === 'no_show' ? [approved] : []),
      sendTemplate: async (_t, input) => (calls.template.push(input), { whatsappMessageId: 'wamid.1' }),
      recordInInbox: async () => undefined,
      alertTenant: () => undefined,
      sleep: async () => undefined,
      ...over,
    };
    return { d, calls };
  }
  const input = (d: Partial<DeliverDeps>) => ({
    tenantId: 'ten',
    appointmentId: 'apt',
    contactId: 'c1',
    phone: '+91 98765 43210',
    consent: true,
    event: 'no_show' as const,
    eventKey: 'no_show@2026-11-20 16:30',
    text: 'we missed you',
    values: appointmentValues({ patientName: 'Rakesh', businessName: 'BrightSmile', date: '2026-11-20', time: '16:30', bookingSlug: 'brightsmile-dental' }),
    deps: d,
  });

  it('outside the 24-hour window, sends the approved template with the Book again link', async () => {
    const { d, calls } = deps();
    const res = await deliverAppointmentMessage(input(d));
    expect(res).toEqual({ status: 'sent', channel: 'template', messageId: 'wamid.1' });
    expect(calls.template[0].templateName).toBe('appointment_missed_v2');
    expect(JSON.stringify(calls.template[0].components)).toContain('brightsmile-dental');
  });

  it('is sent once per missed appointment (the log key de-duplicates)', async () => {
    const { d, calls } = deps({ windowOpen: async () => true });
    expect((await deliverAppointmentMessage(input(d))).status).toBe('sent');
    expect((await deliverAppointmentMessage(input(d))).status).toBe('duplicate');
    expect(calls.text).toBe(1);
  });
});

describe('missed appointment settings', () => {
  it('defaults to on when marked no-show, off for unmarked visits', () => {
    expect(readReminderSettings(null)).toMatchObject({ no_show: true, no_show_auto: false });
    expect(readReminderSettings({ appointmentReminders: { no_show: false, no_show_auto: true } })).toMatchObject({ no_show: false, no_show_auto: true, r_1h: true });
  });

  it('accepts a save that leaves the new switches out (older clients)', () => {
    expect(reminderSettingsSchema.parse({ r_1d: true, r_2h: true, r_1h: false, r_30m: false })).toEqual({ r_1d: true, r_2h: true, r_1h: false, r_30m: false });
    expect(reminderSettingsSchema.safeParse({ no_show: 'yes' }).success).toBe(false);
  });
});
