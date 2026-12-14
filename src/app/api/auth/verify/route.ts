import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendPlatformWelcome } from '@/server/services/platform-whatsapp.service'

export async function POST(req: NextRequest) {
  try {
    const { email, code } = await req.json()

    if (!email || !code) {
      return NextResponse.json({ error: 'Email and verification code are required' }, { status: 400 })
    }

    // Find user with this email
    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase() },
      include: { profile: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'User registration not found or expired' }, { status: 404 })
    }

    // If already verified, return error
    if (user.isVerified) {
      return NextResponse.json({ error: 'User is already verified and active.' }, { status: 400 })
    }

    // Check code
    if (user.verificationToken !== code) {
      return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 })
    }

    // Check expiry
    if (user.verificationTokenExpiry && user.verificationTokenExpiry < new Date()) {
      // Purge the unverified user
      console.log(`[verify] Purging expired unverified user: ${email}`)
      await prisma.user.delete({
        where: { id: user.id }
      })
      return NextResponse.json({
        error: 'Verification code expired. Your registration has been cancelled. Please sign up again.'
      }, { status: 400 })
    }

    // Mark email as verified, but isVerified remains false until super-admin approves
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        verificationToken: null,
        verificationTokenExpiry: null
      }
    })

    // Welcome message from ChatNexGen's own WhatsApp number (Super Admin → Integrations), when set to "on registration".
    void sendPlatformWelcome(user.id, 'registered')

    return NextResponse.json({
      success: true,
      message: 'Email OTP code verified successfully. Please proceed to payment step.',
      userId: updatedUser.id,
      email: updatedUser.email
    })

  } catch (error: any) {
    console.error('[verify] Error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
