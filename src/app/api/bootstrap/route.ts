import { NextResponse } from 'next/server'
import { getSettings, getDeliverySettings, getProducts } from '../../../lib/serverDb'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [settings, delivery, products] = await Promise.all([
      getSettings(),
      getDeliverySettings(),
      getProducts(),
    ])

    return NextResponse.json(
      {
        success: true,
        settings,
        delivery,
        products,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
        },
      }
    )
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
