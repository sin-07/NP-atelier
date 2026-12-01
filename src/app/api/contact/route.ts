import { NextResponse } from 'next/server'
import { sendInquiryNotification } from '../../../lib/email'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { name, email, phone, message, subject, department } = body
    if (!name || !email || !message) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and message are required.' },
        { status: 400 }
      )
    }

    const res = await sendInquiryNotification({
      name,
      email,
      phone,
      message,
      subject,
      department,
    })

    return NextResponse.json({ success: res.success, error: res.error })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
