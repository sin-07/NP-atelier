import { NextResponse } from 'next/server'
import {
  createVerifiedUser,
  generateUserPassword,
  verifyAndConsumeOtp,
} from '../../../../lib/authDb'
import { sendAccountCredentialsEmail } from '../../../../lib/email'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const email = String(body.email || '').trim().toLowerCase()
    const otp = String(body.otp || '').trim()

    if (!email || !otp || otp.length !== 6) {
      return NextResponse.json(
        { success: false, error: 'Please enter the 6-digit OTP sent to your email.' },
        { status: 400 }
      )
    }

    const result = await verifyAndConsumeOtp(email, otp)
    if (result.valid === false) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 })
    }

    const generatedPassword = generateUserPassword(result.record.name)
    const user = await createVerifiedUser(result.record, generatedPassword)

    await sendAccountCredentialsEmail(user.email, user.name, generatedPassword)

    return NextResponse.json({
      success: true,
      user,
      message: `Email verified! Your Login ID & Password have been sent to ${user.email}.`,
    })
  } catch (err: any) {
    console.error('verify-otp error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to verify OTP.' },
      { status: 500 }
    )
  }
}
