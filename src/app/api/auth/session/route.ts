import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { clearAuthCookies, verifyAccessToken, rotateRefreshToken } from '@/lib/auth'
import { accountAccessOf } from '@/lib/auth/account-access'
import { isStaffRole, normalizeFeatures } from '@/lib/auth/staff-access'

export async function GET(req: NextRequest) {
  console.log('--- HITTING /api/auth/session GET ROUTE ---')
  try {
    const cookieStore = await cookies()
    let accessToken = cookieStore.get('accessToken')?.value
    const refreshToken = cookieStore.get('refreshToken')?.value

    let payload = accessToken ? verifyAccessToken(accessToken) : null

    // If access token is expired/missing but refresh token exists, try to rotate
    if (!payload && refreshToken) {
      const rotation = await rotateRefreshToken(refreshToken)
      if (rotation) {
        accessToken = rotation.accessToken
        payload = rotation.user
      }
    }

    if (!payload) {
      return NextResponse.json({ user: null, profile: null })
    }

    // Load User with profile
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { profile: true }
    })

    if (!user) {
      return NextResponse.json({ user: null, profile: null })
    }

    // Unpaid, suspended or expired accounts are not signed in, whatever cookie they hold.
    if (accountAccessOf(user) !== 'ok') {
      await clearAuthCookies()
      return NextResponse.json({ user: null, profile: null })
    }

    // Clinic staff: the features the admin gave them, so the menu shows only those.
    const staff = isStaffRole(user.role)
      ? await prisma.clinicStaff.findUnique({ where: { userId: user.id }, select: { staffRole: true, permissions: true, isActive: true } }).catch(() => null)
      : null

    return NextResponse.json({
      staff: staff ? { role: staff.staffRole, features: staff.isActive ? normalizeFeatures(staff.permissions) : [] } : null,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        created_at: user.createdAt.toISOString()
      },
      profile: user.profile ? {
        id: user.profile.id,
        fullName: user.profile.fullName,
        email: user.profile.email,
        avatarUrl: user.profile.avatarUrl,
        role: user.profile.role,
        tenantId: user.profile.tenantId,
        businessName: user.profile.businessName,
        businessType: user.profile.businessType,
        phoneNumber: (user.profile as any).phoneNumber,
        betaFeatures: user.profile.betaFeatures ?? []
      } : null
    })

  } catch (error: any) {
    console.error('[session] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
