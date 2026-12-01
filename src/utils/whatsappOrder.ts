/**
 * WhatsApp Order & Image Integration Utility for NP Atelier
 * Formats rich, well-structured order messages with full shipping address
 * and shares product images directly without raw Cloudinary URLs.
 */

export function getAbsoluteImageUrl(imgSrc?: string): string {
  if (!imgSrc) return ''
  const clean = String(imgSrc).trim()
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean
  }
  if (typeof window !== 'undefined') {
    const origin = window.location.origin
    return `${origin}${clean.startsWith('/') ? '' : '/'}${clean}`
  }
  return clean
}

export interface StructuredAddressParams {
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  streetAddress?: string
  city?: string
  state?: string
  pincode?: string
  deliveryRegion?: string
  customerAddress?: string
}

function buildStructuredAddressBlock(params: StructuredAddressParams): string {
  const lines: string[] = []

  if (params.customerName) lines.push(`• *Name:* ${params.customerName}`)
  if (params.customerPhone) lines.push(`• *Mobile:* ${params.customerPhone}`)
  if (params.customerEmail && params.customerEmail !== 'patron@npatelier.in') {
    lines.push(`• *Email:* ${params.customerEmail}`)
  }

  const hasStructured = Boolean(params.streetAddress || params.city || params.state || params.pincode)
  if (hasStructured) {
    if (params.streetAddress) lines.push(`• *Street Address:* ${params.streetAddress}`)
    if (params.city) lines.push(`• *City:* ${params.city}`)
    if (params.state) lines.push(`• *State:* ${params.state}`)
    if (params.pincode) lines.push(`• *PIN Code:* ${params.pincode}`)
    if (params.deliveryRegion) lines.push(`• *Delivery Zone:* ${params.deliveryRegion} Zone`)
  } else if (params.customerAddress) {
    lines.push(`• *Delivery Address:* ${params.customerAddress}`)
  } else {
    lines.push(`• *Delivery Address:* Will share in chat`)
  }

  return lines.join('\n')
}

export interface SingleProductOrderParams extends StructuredAddressParams {
  storeName?: string
  contactPhone?: string
  orderId?: string
  title: string
  price: string | number
  quantity?: number
  category?: string
  department?: string
  image?: string
  isComingSoon?: boolean
  description?: string
}

export function buildSingleProductWhatsAppMessage(params: SingleProductOrderParams): string {
  const store = params.storeName || 'NP Atelier'
  const qty = params.quantity && params.quantity > 1 ? params.quantity : 1
  const dept = params.department === 'aquarium' ? 'Exotic Aquatics (Acquario Tropicale)' : 'Artisan Handmade Crafts'

  if (params.isComingSoon) {
    return `*✦ NOTIFY ON LAUNCH INQUIRY ✦*
${params.orderId ? `*Inquiry Ref:* #${params.orderId}\n` : ''}*Store:* ${store}
*Item:* ${params.title}
*Price:* ${params.price}
*Department:* ${dept}

_Hi ${store}, please notify me when "${params.title}" launches and becomes available for order!_`
  }

  const addressBlock = buildStructuredAddressBlock(params)

  return `*✦ NEW PRODUCT ORDER ✦*
${params.orderId ? `*Order Reference:* #${params.orderId}\n` : ''}*Store:* ${store}

*ORDERED ITEM:*
• *Product:* ${params.title}
• *Price:* ${params.price}${qty > 1 ? ` (Qty: ${qty})` : ''}
• *Category:* ${params.category || 'Handmade Craft'}
• *Department:* ${dept}

*CUSTOMER & DELIVERY ADDRESS:*
${addressBlock}

_Hi ${store}, I would like to order this item directly${params.orderId ? ` (Ref: #${params.orderId})` : ''}. Please confirm availability & dispatch tracking details!_`
}

export interface MultiItemCartOrderParams extends StructuredAddressParams {
  storeName?: string
  orderId?: string
  cartItems: Array<{
    title: string
    quantity: number
    price: string | number
    image?: string
    customization?: any
  }>
  subtotal: number
  discountAmount?: number
  couponCode?: string
  shippingCost?: number
  total: number
  paymentMethod?: string
}

export function buildCartWhatsAppMessage(params: MultiItemCartOrderParams): string {
  const store = params.storeName || 'NP Atelier'
  const ref = params.orderId || `CRFT-${Math.floor(100000 + Math.random() * 900000)}`
  const dateStr = new Date().toLocaleDateString('en-IN')

  const itemsList = params.cartItems
    .map((item, idx) => {
      const customText = item.customization
        ? ` [Custom: ${item.customization.palette || ''}${
            item.customization.personalization ? ` / "${item.customization.personalization}"` : ''
          }]`
        : ''
      const photoUrl = getAbsoluteImageUrl(item.image)
      return `${idx + 1}. *${item.title}* x ${item.quantity} (${item.price})${customText}${
        photoUrl ? `\n   📸 Photo: ${photoUrl}` : ''
      }`
    })
    .join('\n\n')

  const discountText =
    params.discountAmount && params.discountAmount > 0
      ? `• *Discount:* -₹${params.discountAmount.toFixed(0)} (${params.couponCode || 'COUPON'})\n`
      : ''

  const addressBlock = buildStructuredAddressBlock(params)

  return `*✦ NEW WHATSAPP ORDER ✦*
*Store:* ${store}
*Order Reference:* #${ref}
*Date:* ${dateStr}

*CUSTOMER & DELIVERY ADDRESS:*
${addressBlock}

*ORDERED ITEMS (${params.cartItems.length}):*
${itemsList}

*PAYMENT & TOTAL:*
• *Items Subtotal:* ₹${params.subtotal.toFixed(0)}
${discountText}• *Courier Shipping:* ₹${(params.shippingCost || 0).toFixed(0)}
• *Total Payable:* ₹${params.total.toFixed(0)}
• *Payment Mode:* ${params.paymentMethod || 'Pay on Delivery (Cash on Delivery / UPI)'}

_Please confirm my order, product availability, and dispatch tracking details!_`
}

/**
 * Triggers WhatsApp order directly to Admin's WhatsApp number (919341297124)
 * with complete, well-structured order details and full delivery address.
 */
export async function sendWhatsAppOrder({
  phone,
  message,
}: {
  phone: string
  message: string
  imageUrl?: string
  imageFilename?: string
}): Promise<boolean> {
  let cleanPhone = (phone || '').replace(/[^0-9]/g, '')
  if (!cleanPhone) {
    cleanPhone = '919341297124'
  } else if (cleanPhone.length === 10) {
    cleanPhone = `91${cleanPhone}`
  }

  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`

  if (typeof window !== 'undefined') {
    window.open(waUrl, '_blank', 'noopener,noreferrer')
  }
  return true
}
