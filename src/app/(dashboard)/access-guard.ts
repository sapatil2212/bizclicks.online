import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { verifyAccessToken, verifyRefreshToken } from '@/lib/auth';
import { accountAccess } from '@/lib/auth/account-access';

/**
 * Server-side gate for every dashboard page: the signed-in account must be
 * paid and active. The proxy only checks that a session cookie is valid, so
 * without this an account that never completed its first payment (or was
 * suspended, or expired) could open the dashboard with a cookie it still
 * holds. Such a session is ended by /api/auth/end-session (only a route
 * handler can clear cookies), which sends the user to login with the reason.
 */
export async function requireActiveAccount(): Promise<void> {
  const store = await cookies();
  const access = store.get('accessToken')?.value;
  const refresh = store.get('refreshToken')?.value;
  // Signature only: who the cookie belongs to. The proxy and the APIs check the session itself.
  const payload = (access ? verifyAccessToken(access) : null) ?? (refresh ? verifyRefreshToken(refresh) : null);
  if (!payload) redirect('/api/auth/end-session');
  if ((await accountAccess(payload.userId)) !== 'ok') redirect('/api/auth/end-session');
}
