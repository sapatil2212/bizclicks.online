import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

import { clearAuthCookies, verifyAccessToken, verifyRefreshToken } from '@/lib/auth'
import { ACCESS_ERROR_PARAM, accountAccess } from '@/lib/auth/account-access'
import { revokeAllSessionsForUser } from '@/lib/auth-sessions'

/**
 * GET /api/auth/end-session — where the dashboard sends a browser whose
 * account may not use the app (first payment not completed, suspended or
 * expired). Ends that account's sessions, clears the cookies and opens login
 * with the reason. The account is checked again here, so this URL cannot
 * sign out an account that is allowed in: that one goes back to the dashboard.
 */
export async function GET(req: NextRequest) {
  const store = await cookies()
  const access = store.get('accessToken')?.value
  const refresh = store.get('refreshToken')?.value
  const payload = (access ? verifyAccessToken(access) : null) ?? (refresh ? verifyRefreshToken(refresh) : null)

  const state = payload ? await accountAccess(payload.userId) : 'missing'
  if (payload && state === 'ok') return NextResponse.redirect(new URL('/dashboard', req.url))

  if (payload && state !== 'missing') await revokeAllSessionsForUser(payload.userId).catch(() => undefined)
  await clearAuthCookies()

  const url = new URL('/login', req.url)
  url.searchParams.set('error', ACCESS_ERROR_PARAM[state === 'ok' ? 'missing' : state])
  return NextResponse.redirect(url)
}
