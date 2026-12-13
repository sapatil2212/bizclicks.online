import { describe, expect, it } from 'vitest';

import { planTokenChanges, tokenChangedText, type BoardCellLike } from './queue-token-sync';

const cell = (token: number, time: string, id: string | null, state = 'waiting', past = false): BoardCellLike => ({
  token,
  time,
  past,
  appointment: id ? { id, state } : null,
});

describe('planTokenChanges', () => {
  it('finds patients whose slot number no longer matches the number they were told', () => {
    // The doctor now starts at 10:00 instead of 09:00: the 11:00 slot moved from token 9 to token 5.
    const cells = [cell(1, '10:00', 'a'), cell(5, '11:00', 'b'), cell(6, '11:15', 'c')];
    const recorded = new Map<string, number | null>([['a', 1], ['b', 9], ['c', 6]]);
    expect(planTokenChanges(cells, recorded)).toEqual([{ appointmentId: 'b', from: 9, to: 5, time: '11:00' }]);
  });

  it('records a number for a patient who never had one, without a "from"', () => {
    expect(planTokenChanges([cell(3, '09:30', 'a')], new Map([['a', null]]))).toEqual([{ appointmentId: 'a', from: null, to: 3, time: '09:30' }]);
  });

  it('leaves alone patients already called, seen or marked no-show, and slots that have passed', () => {
    const cells = [cell(1, '09:00', 'a', 'serving'), cell(2, '09:15', 'b', 'done'), cell(3, '09:30', 'c', 'no_show'), cell(4, '09:45', 'd', 'waiting', true)];
    const recorded = new Map<string, number | null>([['a', 7], ['b', 7], ['c', 7], ['d', 7]]);
    expect(planTokenChanges(cells, recorded)).toEqual([]);
  });

  it('ignores appointments it was not asked about and empty slots', () => {
    const cells = [cell(1, '09:00', null), cell(2, '09:15', 'x')];
    expect(planTokenChanges(cells, new Map([['other', 5]]))).toEqual([]);
  });
});

describe('tokenChangedText', () => {
  it('gives the new and old number, the visit details and the live queue link', () => {
    const text = tokenChangedText({ name: 'Ramesh', clinic: 'BrightSmile Dental Clinic', doctor: 'Mehta', date: '2026-12-15', time: '17:30', to: 5, from: 9, ref: 'APT-261215-K7Q2M', link: 'https://chatnexgen.online/queue/my/abc' });
    expect(text).toContain('*BrightSmile Dental Clinic*');
    expect(text).toContain('Dr. Mehta');
    expect(text).toContain('New queue no: *5* (was 9)');
    expect(text).toContain('5:30 PM');
    expect(text).toContain('APT-261215-K7Q2M');
    expect(text).toContain('https://chatnexgen.online/queue/my/abc');
  });

  it('leaves out the doctor and link lines when there are none', () => {
    const text = tokenChangedText({ name: 'Ramesh', clinic: 'Clinic', doctor: null, date: '2026-12-15', time: '09:00', to: 2, from: 3, ref: 'R1', link: '' });
    expect(text).not.toContain('🩺');
    expect(text).not.toContain('live queue');
  });
});
