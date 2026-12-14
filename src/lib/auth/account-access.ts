/**
 * May this account use the app right now? The same rule login applies
 * (/api/auth/login), re-checked on every authenticated request so a session
 * cookie alone is never enough:
 *
 *   - `isVerified` must be true. A new signup stays false until its first
 *     payment is confirmed (or a super admin activates it); suspended
 *     accounts are false too.
 *   - the subscription must not have ended (`subscriptionExpiresAt`).
 *
 * Team members, doctors and clinic staff are created verified without an
 * expiry, so they pass.
 */

import { prisma } from '@/lib/prisma';

export type AccountAccess = 'ok' | 'inactive' | 'expired' | 'missing';

export function accountAccessOf(user: { isVerified: boolean; subscriptionExpiresAt: Date | null } | null, now = new Date()): AccountAccess {
  if (!user) return 'missing';
  const expired = Boolean(user.subscriptionExpiresAt && user.subscriptionExpiresAt < now);
  if (expired) return 'expired';
  return user.isVerified ? 'ok' : 'inactive';
}

export async function accountAccess(userId: string): Promise<AccountAccess> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isVerified: true, subscriptionExpiresAt: true } });
  return accountAccessOf(user);
}

/** The login-page notice for an account that cannot use the app. */
export const ACCESS_ERROR_PARAM: Record<Exclude<AccountAccess, 'ok'>, string> = {
  inactive: 'payment_required',
  expired: 'subscription_expired',
  missing: 'signed_out',
};
