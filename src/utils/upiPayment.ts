import { SITE_URL } from '../lib/siteUrl'

export interface UpiParams {
  upiId: string
  payeeName?: string
  amount: number
  orderId: string
}

export function normalizeIndianPhone(phone?: string | null): string {
  const digits = String(phone || '').replace(/[^0-9]/g, '')
  if (!digits) return ''
  if (digits.length === 10) return `91${digits}`
  return digits
}

export function buildUpiDeepLink({ upiId, payeeName = 'NP Atelier', amount, orderId }: UpiParams): string {
  const cleanUpi = upiId.trim()
  const cleanAmount = Math.max(1, Number(amount) || 0).toFixed(2)
  const note = `NP Atelier Order #${orderId}`

  const params = new URLSearchParams({
    pa: cleanUpi,
    pn: payeeName.trim() || 'NP Atelier',
    am: cleanAmount,
    cu: 'INR',
    tn: note,
    tr: orderId,
  })
  return `upi://pay?${params.toString()}`
}

export function buildCustomerUpiWhatsAppUrl(opts: {
  customerPhone?: string
  customerName?: string
  orderId: string
  amount: number
  upiId?: string
  payeeName?: string
}): string {
  const phone = normalizeIndianPhone(opts.customerPhone)
  const cleanUpi = (opts.upiId || '').trim()
  const formattedAmt = `₹${Math.round(Number(opts.amount) || 0).toLocaleString('en-IN')}`
  const profilePayUrl = `${SITE_URL}/profile?tab=orders`

  const lines = [
    `Namaste ${opts.customerName || 'Patron'}! ✨`,
    `Your order *#${opts.orderId}* at *NP Atelier* is *Confirmed* & available!`,
    ``,
    `*Payable Amount:* ${formattedAmt} (0% Extra Fee)`,
  ]

  if (cleanUpi) {
    const upiLink = buildUpiDeepLink({
      upiId: cleanUpi,
      payeeName: opts.payeeName || 'NP Atelier',
      amount: opts.amount,
      orderId: opts.orderId,
    })
    lines.push(`*Merchant UPI ID:* ${cleanUpi}`)
    lines.push(``)
    lines.push(`👉 *1-Tap Pay via UPI App (GPay/PhonePe/Paytm):*`)
    lines.push(upiLink)
  }

  lines.push(``)
  lines.push(`🌐 *Or Pay via QR / UPI on Website:*`)
  lines.push(profilePayUrl)
  lines.push(``)
  lines.push(`After paying, please share a quick screenshot here so we can begin packing immediately! 🎁`)

  const text = encodeURIComponent(lines.join('\n'))
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`
}

export function buildPaymentProofWhatsAppUrl(opts: {
  adminPhone?: string
  orderId: string
  amount: number
  customerName?: string
}): string {
  const phone = normalizeIndianPhone(opts.adminPhone) || '919341297124'
  const formattedAmt = `₹${Math.round(Number(opts.amount) || 0).toLocaleString('en-IN')}`
  const text = encodeURIComponent(
    `Hi NP Atelier! ✅\n\nI have completed the UPI payment of *${formattedAmt}* for *Order #${opts.orderId}* (${opts.customerName || 'Customer'}).\n\nAttaching screenshot below for confirmation.`
  )
  return `https://wa.me/${phone}?text=${text}`
}
