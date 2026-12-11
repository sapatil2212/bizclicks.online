import { describe, expect, it } from 'vitest';

import { blockingExceptions, exceptionsToRecord } from './exceptions';
import { eachDate, isDate, leaveDatesProblem, leavePhase, listBlockedDates, MAX_LEAVE_DAYS, mergeProfileDates, otherwiseBlocked, reinstateBlocker, removeProfileDate, setLeaveDates } from './doctor-leave';

const TODAY = '2026-12-11';

describe('leave dates', () => {
  it('lists every day of a range, across month ends', () => {
    expect(eachDate('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(eachDate('2026-12-11', '2026-12-11')).toEqual(['2026-12-11']);
    expect(eachDate('2026-12-12', '2026-12-11')).toEqual([]);
  });

  it('accepts only real dates', () => {
    expect(isDate('2026-02-28')).toBe(true);
    expect(isDate('2026-02-30')).toBe(false);
    expect(isDate('11-12-2026')).toBe(false);
  });

  it('refuses dates in the past, backwards or too long', () => {
    const check = (startDate: string, endDate: string, currentStart?: string) => leaveDatesProblem({ startDate, endDate, today: TODAY, currentStart });
    expect(check(TODAY, TODAY)).toBeNull();
    expect(check('2026-12-12', '2026-12-11')).toMatch(/cannot be before/);
    expect(check('2026-12-10', '2026-12-12')).toMatch(/start in the past/);
    expect(check('2026-12-11', '2027-06-01')).toMatch(new RegExp(String(MAX_LEAVE_DAYS)));
  });

  it('lets an ongoing leave keep its past start, but not end in the past', () => {
    const check = (startDate: string, endDate: string) => leaveDatesProblem({ startDate, endDate, today: TODAY, currentStart: '2026-12-09' });
    expect(check('2026-12-09', '2026-12-11')).toBeNull();
    expect(check('2026-12-08', '2026-12-11')).toMatch(/start in the past/);
    expect(check('2026-12-09', '2026-12-10')).toMatch(/end in the past/);
  });

  it('knows where a leave stands', () => {
    const phase = (startDate: string, endDate: string, status = 'active') => leavePhase({ status, startDate, endDate }, TODAY);
    expect(phase('2026-12-10', '2026-12-12')).toBe('ongoing');
    expect(phase(TODAY, TODAY)).toBe('ongoing');
    expect(phase('2026-12-12', '2026-12-12')).toBe('upcoming');
    expect(phase('2026-12-01', '2026-12-10')).toBe('ended');
    expect(phase(TODAY, TODAY, 'cancelled')).toBe('cancelled');
  });
});

describe('dates stored on the doctor', () => {
  const profile = [{ date: '2026-12-20', is_available: false, reason: 'Conference' }];

  it('adds a leave without touching the profile dates, and blocks booking', () => {
    const stored = setLeaveDates(profile, 'L1', ['2026-12-12', '2026-12-13']);
    expect(blockingExceptions(stored).map((e) => e.date)).toEqual(['2026-12-12', '2026-12-13', '2026-12-20']);
    expect(exceptionsToRecord(stored)).toMatchObject({ '2026-12-12': 'On leave', '2026-12-20': 'Conference' });
  });

  it('never stores why the doctor is away, since patients can be shown it', () => {
    expect(JSON.stringify(setLeaveDates([], 'L1', ['2026-12-12']))).toContain('"On leave"');
  });

  it('removes only its own dates when the leave is cancelled', () => {
    const two = setLeaveDates(setLeaveDates(profile, 'L1', ['2026-12-12']), 'L2', ['2026-12-13']);
    expect(listBlockedDates(setLeaveDates(two, 'L1', [])).map((e) => e.date)).toEqual(['2026-12-13', '2026-12-20']);
  });

  it('reads the older map form', () => {
    expect(listBlockedDates(setLeaveDates({ '2026-12-25': 'Holiday' }, 'L1', ['2026-12-12'])).map((e) => e.date)).toEqual(['2026-12-12', '2026-12-25']);
  });

  it('keeps an active leave when the doctor form saves its own list', () => {
    const stored = setLeaveDates(profile, 'L1', ['2026-12-12']);
    // The form was opened before the leave existed, or dropped the date.
    const merged = mergeProfileDates(stored, [{ date: '2026-12-21', reason: 'Wedding' }], new Set(['L1']));
    expect(listBlockedDates(merged)).toEqual([
      { date: '2026-12-12', reason: 'On leave', leaveId: 'L1' },
      { date: '2026-12-21', reason: 'Wedding', leaveId: null },
    ]);
  });

  it('lets the form drop dates of a leave that is no longer active', () => {
    const stored = setLeaveDates([], 'GONE', ['2026-12-12']);
    expect(mergeProfileDates(stored, [], new Set())).toEqual([]);
  });

  it('removes one profile date and leaves the leave-owned ones', () => {
    const stored = setLeaveDates(profile, 'L1', ['2026-12-20']);
    expect(listBlockedDates(removeProfileDate(stored, '2026-12-20'))).toEqual([{ date: '2026-12-20', reason: 'On leave', leaveId: 'L1' }]);
  });

  it('finds dates that stay blocked after this leave: holidays and other off-days', () => {
    const stored = setLeaveDates(profile, 'L1', ['2026-12-19', '2026-12-20', '2026-12-25']);
    const blocked = otherwiseBlocked(stored, [{ date: '2026-12-25', is_closed: true, reason: 'Christmas' }], 'L1');
    expect([...blocked].sort()).toEqual(['2026-12-20', '2026-12-25']);
  });
});

describe('reinstating an appointment', () => {
  const base = {
    status: 'cancelled',
    at: new Date('2026-12-12T05:00:00Z'),
    now: new Date('2026-12-11T06:00:00Z'),
    date: '2026-12-12',
    blockedDates: new Set<string>(),
    patientName: 'Ravi Patil',
    laterBookings: [] as Array<{ patientName?: string | null }>,
  };

  it('goes back when nothing is in the way', () => {
    expect(reinstateBlocker(base)).toBeNull();
  });

  it('stays as it is when the time has passed, the day is still blocked, or someone changed it', () => {
    expect(reinstateBlocker({ ...base, now: new Date('2026-12-12T05:00:01Z') })).toBe('past');
    expect(reinstateBlocker({ ...base, blockedDates: new Set(['2026-12-12']) })).toBe('blocked');
    expect(reinstateBlocker({ ...base, status: 'scheduled' })).toBe('changed');
  });

  it('does not double-book a patient who already rebooked', () => {
    expect(reinstateBlocker({ ...base, laterBookings: [{ patientName: ' ravi patil ' }] })).toBe('rebooked');
    // No name on the new booking: same phone, so assume the same patient.
    expect(reinstateBlocker({ ...base, laterBookings: [{ patientName: null }] })).toBe('rebooked');
  });

  it('still reinstates when the new booking is for a relative on the same phone', () => {
    expect(reinstateBlocker({ ...base, laterBookings: [{ patientName: 'Meera Patil' }] })).toBeNull();
  });
});
