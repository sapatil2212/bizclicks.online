import { describe, expect, it } from 'vitest';

import { accountAccessOf } from './account-access';

const now = new Date('2026-12-14T10:00:00Z');

describe('accountAccessOf', () => {
  it('lets in an active, paid account and accounts without an expiry (team, doctors, staff)', () => {
    expect(accountAccessOf({ isVerified: true, subscriptionExpiresAt: new Date('2027-01-14T00:00:00Z') }, now)).toBe('ok');
    expect(accountAccessOf({ isVerified: true, subscriptionExpiresAt: null }, now)).toBe('ok');
  });

  it('refuses a signup whose first payment was never completed, and suspended accounts', () => {
    expect(accountAccessOf({ isVerified: false, subscriptionExpiresAt: null }, now)).toBe('inactive');
    expect(accountAccessOf({ isVerified: false, subscriptionExpiresAt: new Date('2027-01-01T00:00:00Z') }, now)).toBe('inactive');
  });

  it('refuses an expired subscription even if the account is still marked verified', () => {
    expect(accountAccessOf({ isVerified: true, subscriptionExpiresAt: new Date('2026-12-13T00:00:00Z') }, now)).toBe('expired');
  });

  it('refuses a deleted account', () => {
    expect(accountAccessOf(null, now)).toBe('missing');
  });
});
