import { NextResponse } from 'next/server'
import {
  addCustomerReviewToDb,
  CustomerReview,
  deleteCustomerReviewFromDb,
  getCustomerReviews,
  updateCustomerReviewStatusInDb,
} from '../../../lib/serverDb'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const scope = searchParams.get('scope')
    const isAdmin = scope === 'admin'

    const reviews = await getCustomerReviews(!isAdmin)
    const pendingCount = isAdmin
      ? reviews.filter((r) => r.status === 'pending').length
      : 0
    const approvedCount = isAdmin
      ? reviews.filter((r) => r.status === 'approved').length
      : reviews.length

    return NextResponse.json(
      {
        success: true,
        reviews,
        pendingCount,
        approvedCount,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load reviews' },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const author = String(body.author || '').trim()
    const text = String(body.text || '').trim()
    const title = String(body.title || '').trim()
    const city = String(body.city || '').trim()
    const email = String(body.email || '').trim()
    const productName = String(body.productName || '').trim()
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)))

    if (author.length < 2) {
      return NextResponse.json(
        { success: false, error: 'Please enter your name (at least 2 characters).' },
        { status: 400 }
      )
    }
    if (text.length < 5) {
      return NextResponse.json(
        { success: false, error: 'Please write a short review (at least 5 characters).' },
        { status: 400 }
      )
    }

    const newReview: CustomerReview = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      author,
      email: email || undefined,
      city: city || undefined,
      title: title || undefined,
      productName: productName || undefined,
      rating,
      text,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }

    const saved = await addCustomerReviewToDb(newReview)
    return NextResponse.json({
      success: true,
      review: saved,
      message: 'Review submitted! It will appear on the website once verified by our Admin.',
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to submit review' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json()
    const id = String(body.id || '').trim()
    const status = body.status

    if (!id || !['pending', 'approved', 'rejected'].includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Valid review id and status are required.' },
        { status: 400 }
      )
    }

    const reviews = await updateCustomerReviewStatusInDb(id, status)
    return NextResponse.json({
      success: true,
      reviews,
      pendingCount: reviews.filter((r) => r.status === 'pending').length,
      approvedCount: reviews.filter((r) => r.status === 'approved').length,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update review status' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Review id is required.' },
        { status: 400 }
      )
    }

    const reviews = await deleteCustomerReviewFromDb(id)
    return NextResponse.json({
      success: true,
      reviews,
      pendingCount: reviews.filter((r) => r.status === 'pending').length,
      approvedCount: reviews.filter((r) => r.status === 'approved').length,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to delete review' },
      { status: 500 }
    )
  }
}
