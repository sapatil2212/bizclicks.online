import { describe, expect, it } from 'vitest';

import { allowedActions, followUpView, INVITE_REMIND_AFTER_MS, inviteReminderDue, offerDay, pickListSlots, type FollowUpInput, type FollowUpRecord } from './follow-up';

const TODAY = '2026-12-07';
const NOW = new Date('2026-12-07T06:30:00Z'); // 12:00 IST
const H = 60 * 60 * 1000;

const record = (over: Partial<FollowUpRecord> = {}): FollowUpRecord => ({
  dueDate: '2026-12-09',
  status: 'due',
  invitedAt: null,
  inviteExpiresAt: null,
  reminderSentAt: null,
  appointmentId: null,
  bookedAt: null,
  closedAt: null,
  ...over,
});
const input = (over: Partial<FollowUpInput> = {}): FollowUpInput => ({ followUpDate: '2026-12-09', today: TODAY, now: NOW, record: null, booking: null, laterAppointment: null, ...over });

describe('followUpView', () => {
  it('is due before the date and overdue after it', () => {
    expect(followUpView(input())).toMatchObject({ state: 'due', visible: true });
    expect(followUpView(input({ followUpDate: '2026-12-06' }))).toMatchObject({ state: 'overdue', visible: true });
  });

  it('stays closed, and off the open list', () => {
    expect(followUpView(input({ record: record({ status: 'closed', closedAt: NOW }) }))).toMatchObject({ state: 'closed', visible: false });
  });

  it('ignores a record made for an earlier follow-up date (the doctor moved it)', () => {
    expect(followUpView(input({ followUpDate: '2026-12-12', record: record({ status: 'closed' }) })).state).toBe('due');
  });

  it('shows a booking with its date and time on the day it was booked, then drops it', () => {
    const booking = { id: 'a1', date: '2026-12-09', time: '10:30', status: 'scheduled' };
    const today = followUpView(input({ record: record({ status: 'booked', appointmentId: 'a1', bookedAt: NOW }), booking }));
    expect(today).toMatchObject({ state: 'booked', booking: { date: '2026-12-09', time: '10:30' }, visible: true });
    const yesterday = followUpView(input({ record: record({ status: 'booked', appointmentId: 'a1', bookedAt: new Date(NOW.getTime() - 24 * H) }), booking }));
    expect(yesterday).toMatchObject({ state: 'booked', visible: false });
  });

  it('is due again when the booked appointment was cancelled or deleted', () => {
    expect(followUpView(input({ record: record({ status: 'booked', appointmentId: 'a1', bookedAt: NOW }), booking: { id: 'a1', date: '2026-12-09', time: '10:30', status: 'cancelled' } })).state).toBe('due');
    expect(followUpView(input({ record: record({ status: 'booked', appointmentId: 'a1', bookedAt: NOW }), booking: null })).state).toBe('due');
  });

  it('counts a later appointment booked some other way as booked (hidden)', () => {
    expect(followUpView(input({ laterAppointment: { id: 'x', date: '2026-12-10', time: '09:00', status: 'scheduled' } }))).toMatchObject({ state: 'booked', visible: false });
  });

  it('waits for the patient while the invitation is open, then goes back to due marked "no reply"', () => {
    const open = record({ status: 'invited', invitedAt: new Date(NOW.getTime() - H), inviteExpiresAt: new Date(NOW.getTime() + 47 * H) });
    expect(followUpView(input({ record: open }))).toMatchObject({ state: 'invited', noReply: false, visible: true });
    const expired = record({ dueDate: '2026-12-06', status: 'invited', invitedAt: new Date(NOW.getTime() - 50 * H), inviteExpiresAt: new Date(NOW.getTime() - H), reminderSentAt: new Date(NOW.getTime() - 20 * H) });
    expect(followUpView(input({ record: expired, followUpDate: '2026-12-06' }))).toMatchObject({ state: 'overdue', noReply: true, reminded: true, visible: true });
  });

  it('a closed follow-up stays closed even if the patient booked later', () => {
    expect(followUpView(input({ record: record({ status: 'closed' }), laterAppointment: { id: 'x', date: '2026-12-10', time: '09:00', status: 'scheduled' } })).state).toBe('closed');
  });
});

describe('allowedActions', () => {
  it('matches each state', () => {
    expect(allowedActions('due')).toEqual({ close: true, book: true, invite: true, reopen: false });
    expect(allowedActions('invited')).toEqual({ close: true, book: true, invite: false, reopen: false });
    expect(allowedActions('closed')).toEqual({ close: false, book: false, invite: false, reopen: true });
    expect(allowedActions('booked')).toEqual({ close: false, book: false, invite: false, reopen: false });
  });
});

describe('inviteReminderDue', () => {
  const invited = (hoursAgo: number, over: Partial<FollowUpRecord> = {}) => record({ status: 'invited', invitedAt: new Date(NOW.getTime() - hoursAgo * H), inviteExpiresAt: new Date(NOW.getTime() - hoursAgo * H + 48 * H), ...over });
  it('reminds once, a day after an unanswered invitation', () => {
    expect(inviteReminderDue(invited(23), NOW)).toBe(false);
    expect(inviteReminderDue(invited(INVITE_REMIND_AFTER_MS / H), NOW)).toBe(true);
    expect(inviteReminderDue(invited(30, { reminderSentAt: NOW }), NOW)).toBe(false);
  });
  it('never after the invitation expired or was answered', () => {
    expect(inviteReminderDue(invited(49), NOW)).toBe(false);
    expect(inviteReminderDue(invited(30, { status: 'booked' }), NOW)).toBe(false);
  });
});

describe('offerDay', () => {
  const days = [
    { date: '2026-12-09', slots: [] },
    { date: '2026-12-10', slots: ['10:00'] },
    { date: '2026-12-07', slots: ['16:00'] },
  ];
  it('offers the follow-up date, or the next day with free times (leave, full, closed)', () => {
    expect(offerDay([{ date: '2026-12-09', slots: ['09:00'] }], '2026-12-09', TODAY)).toEqual({ date: '2026-12-09', slots: ['09:00'], moved: false });
    expect(offerDay(days, '2026-12-09', TODAY)).toEqual({ date: '2026-12-10', slots: ['10:00'], moved: true });
  });
  it('starts from today when the date has passed', () => {
    expect(offerDay(days, '2026-12-01', TODAY)?.date).toBe('2026-12-07');
  });
  it('returns null when nothing is free', () => {
    expect(offerDay([{ date: '2026-12-09', slots: [] }], '2026-12-09', TODAY)).toBeNull();
  });
});

describe('pickListSlots', () => {
  it('keeps every slot when they fit, spreads them over the day otherwise', () => {
    expect(pickListSlots(['09:00', '09:30'])).toEqual(['09:00', '09:30']);
    const many = Array.from({ length: 20 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
    const picked = pickListSlots(many);
    expect(picked).toHaveLength(10);
    expect(picked[0]).toBe('09:00');
    expect(picked[9] > '17:00').toBe(true);
  });
});
