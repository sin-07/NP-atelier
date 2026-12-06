import { NextResponse } from 'next/server'
import {
  findUserByEmail,
  generateSixDigitOtp,
  savePendingOtp,
} from '../../../../lib/authDb'
import { sendSignupOtpEmail } from '../../../../lib/email'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const phone = String(body.phone || '').trim()
    const address = String(body.address || '').trim()
    const pincode = String(body.pincode || '').trim()
    const city = String(body.city || '').trim()
    const state = String(body.state || '').trim()

    if (!name || !email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid full name and email address.' },
        { status: 400 }
      )
    }

    const existing = await findUserByEmail(email)
    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: 'An account with this email already exists. Please Sign In instead.',
        },
        { status: 409 }
      )
    }

    const otp = generateSixDigitOtp()
    await savePendingOtp({
      email,
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      name,
      phone,
      address,
      pincode,
      city,
      state,
    })

    await sendSignupOtpEmail(email, name, otp)

    return NextResponse.json({
      success: true,
      message: `6-digit verification OTP sent to ${email}.`,
    })
  } catch (err: any) {
    console.error('send-otp error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to send verification OTP.' },
      { status: 500 }
    )
  }
}
