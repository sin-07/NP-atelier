import { NextResponse } from 'next/server'
import { findUserByEmail, verifyPassword } from '../../../../lib/authDb'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required.' },
        { status: 400 }
      )
    }

    const userRecord = await findUserByEmail(email)
    if (!userRecord) {
      return NextResponse.json(
        { success: false, error: 'No account found with this email. Please Create Account first.' },
        { status: 404 }
      )
    }

    const isValid = verifyPassword(password, userRecord.passwordHash)
    if (!isValid) {
      return NextResponse.json(
        {
          success: false,
          error: 'Incorrect password. Please use the password sent to your email.',
        },
        { status: 401 }
      )
    }

    const { passwordHash: _omit, ...safeUser } = userRecord
    return NextResponse.json({
      success: true,
      user: safeUser,
    })
  } catch (err: any) {
    console.error('auth login error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Authentication failed.' },
      { status: 500 }
    )
  }
}
