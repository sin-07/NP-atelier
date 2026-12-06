import nodemailer from 'nodemailer'

const smtpUser = process.env.SMTP_USER || 'npatelierindia@gmail.com'
const smtpPass = (process.env.SMTP_PASS || 'jbyjvifeinpsqhtg').replace(/\s+/g, '')
const smtpFrom = process.env.SMTP_FROM || `"NP Atelier" <${smtpUser}>`
const adminEmail = process.env.ADMIN_EMAIL || 'npatelierindia@gmail.com'

/**
 * Singleton Nodemailer Transporter configured with Gmail SMTP
 */
export const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
})

/**
 * Format currency for Indian Rupees
 */
function formatCurrency(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount.replace(/[^0-9.]/g, '')) : Number(amount) || 0
  return `₹${num.toLocaleString('en-IN')}`
}

/**
 * Send rich HTML emails for a new order (configurable for Admin / Customer)
 */
export async function sendOrderNotifications(
  order: any,
  options: { sendToAdmin?: boolean; sendToCustomer?: boolean } = { sendToAdmin: true, sendToCustomer: true }
) {
  const { sendToAdmin = true, sendToCustomer = true } = options
  const results = { customerSent: false, adminSent: false, errors: [] as string[] }

  const customerEmail =
    order.customer?.userEmail ||
    order.customer?.email ||
    order.customer?.userId ||
    ''
  const customerName = order.customer?.fullName || order.customer?.name || 'Valued Patron'
  const customerPhone = order.customer?.phone || 'Not provided'
  const customerAddress = [
    order.customer?.address,
    order.customer?.city,
    order.customer?.state,
    order.customer?.zip || order.customer?.pincode,
  ]
    .filter(Boolean)
    .join(', ') || 'Online Order'

  const itemsHtml = Array.isArray(order.items)
    ? order.items
        .map(
          (item: any) => `
      <tr style="border-bottom: 1px solid #EFE8DC;">
        <td style="padding: 12px 8px; vertical-align: top;">
          ${
            item.image
              ? `<img src="${item.image}" alt="${item.title}" style="width: 54px; height: 54px; object-fit: cover; border-radius: 8px; border: 1px solid #E5DCCF;" />`
              : ''
          }
        </td>
        <td style="padding: 12px 8px; vertical-align: middle;">
          <strong style="color: #141210; font-size: 14px;">${item.title}</strong>
          ${
            item.customization
              ? `<br><span style="font-size: 11px; color: #7A5B32;">Palette: ${item.customization.palette || ''} ${
                  item.customization.personalization ? `| "${item.customization.personalization}"` : ''
                }</span>`
              : ''
          }
          <div style="font-size: 12px; color: #7A5B32; margin-top: 4px;">Qty: ${item.quantity || 1}</div>
        </td>
        <td style="padding: 12px 8px; vertical-align: middle; text-align: right; font-weight: bold; color: #7A5B32; font-size: 14px;">
          ${typeof item.price === 'number' ? `₹${item.price}` : item.price}
        </td>
      </tr>
    `
        )
        .join('')
    : ''

  // 1. Send Order Notification to Admin
  if (sendToAdmin) {
  try {
    const adminSubject = `✨ New Order Alert: #${order.orderId} from ${customerName} (${formatCurrency(order.total)})`
    const adminHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #FCF9F4; border: 1px solid #E5DCCF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
        <!-- Header -->
        <div style="background: #141210; color: #FAF6EF; padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 1px; color: #D4AF78;">NP ATELIER &amp; ACQUARIO</h1>
          <p style="margin: 6px 0 0; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #FAF6EF; opacity: 0.85;">Administrative Executive Notification</p>
        </div>

        <div style="padding: 28px 24px;">
          <div style="background: #EFE8DC; border-radius: 12px; padding: 16px; margin-bottom: 24px; border: 1px solid #DFD5C6;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <span style="font-size: 12px; color: #7A5B32; font-weight: bold;">ORDER REFERENCE:</span>
              <span style="font-size: 13px; font-weight: bold; color: #141210;">#${order.orderId}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <span style="font-size: 12px; color: #7A5B32; font-weight: bold;">TOTAL REVENUE:</span>
              <span style="font-size: 16px; font-weight: 800; color: #047857;">${formatCurrency(order.total)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <span style="font-size: 12px; color: #7A5B32; font-weight: bold;">DELIVERY ZONE:</span>
              <span style="font-size: 12px; font-weight: 600; color: #141210;">${order.deliveryRegion || 'North'} Region (₹${order.deliveryFee ?? order.shipping ?? 0})</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="font-size: 12px; color: #7A5B32; font-weight: bold;">ORDER DATE:</span>
              <span style="font-size: 12px; color: #5C4D3C;">${order.date}</span>
            </div>
          </div>

          <h3 style="font-size: 15px; color: #141210; margin: 0 0 10px; border-bottom: 2px solid #D4AF78; padding-bottom: 6px;">Customer &amp; Shipping Particulars</h3>
          <p style="margin: 4px 0; font-size: 13px; color: #141210;"><strong>Name:</strong> ${customerName}</p>
          <p style="margin: 4px 0; font-size: 13px; color: #141210;"><strong>Phone:</strong> <a href="tel:${customerPhone}" style="color: #047857; text-decoration: none;">${customerPhone}</a> | <a href="https://wa.me/${customerPhone.replace(/[^0-9]/g, '')}" style="color: #047857; font-weight: bold;">Open WhatsApp</a></p>
          <p style="margin: 4px 0; font-size: 13px; color: #141210;"><strong>Email:</strong> ${customerEmail || 'Not supplied'}</p>
          <p style="margin: 4px 0; font-size: 13px; color: #141210;"><strong>Address:</strong> ${customerAddress}</p>

          <h3 style="font-size: 15px; color: #141210; margin: 24px 0 10px; border-bottom: 2px solid #D4AF78; padding-bottom: 6px;">Ordered Items (${order.items?.length || 1})</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div style="text-align: center; margin-top: 30px;">
            <a href="https://npatelier.in/admin" style="background: #141210; color: #D4AF78; padding: 12px 28px; text-decoration: none; font-weight: bold; border-radius: 50px; font-size: 13px; display: inline-block; border: 1px solid #D4AF78;">Open Executive Admin Console</a>
          </div>
        </div>

        <div style="background: #FAF6EF; padding: 16px; text-align: center; font-size: 11px; color: #5C4D3C; border-top: 1px solid #EFE8DC;">
          © ${new Date().getFullYear()} NP Atelier India • Production Administrative Dispatch System
        </div>
      </div>
    `

    await transporter.sendMail({
      from: smtpFrom,
      to: adminEmail,
      subject: adminSubject,
      html: adminHtml,
    })
    results.adminSent = true
  } catch (err: any) {
    console.error('Admin order email error:', err.message)
    results.errors.push(`Admin email failed: ${err.message}`)
  }
  }

  // 2. Send Order Confirmation to Customer (only when Admin confirms the order)
  const isRealCustomerEmail =
    customerEmail &&
    customerEmail.includes('@') &&
    customerEmail !== 'patron@npatelier.in' &&
    customerEmail !== 'whatsapp-order@npatelier.in'

  if (sendToCustomer && isRealCustomerEmail) {
    try {
      const custSubject = `✨ Order Confirmation #${order.orderId} - NP Atelier & Acquario Tropicale`
      const custHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FCF9F4; border: 1px solid #E5DCCF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
          <!-- Header -->
          <div style="background: #141210; color: #FAF6EF; padding: 28px 24px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 1px; color: #D4AF78;">NP ATELIER</h1>
            <p style="margin: 6px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; color: #FAF6EF; opacity: 0.85;">Luxury Crafts &amp; Exotic Aquatics</p>
          </div>

          <div style="padding: 32px 24px;">
            <h2 style="font-size: 20px; color: #141210; margin: 0 0 8px; font-weight: 700;">Thank You for Your Bespoke Order, ${customerName}!</h2>
            <p style="font-size: 14px; color: #5C4D3C; line-height: 1.6; margin: 0 0 24px;">
              We have received your order <strong>#${order.orderId}</strong>. Our artisans and aquarists are preparing your items with insulated oxygenated packaging and certified transit protection.
            </p>

            <div style="background: #FAF6EF; border: 1px solid #E5DCCF; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px;">
              <table style="width: 100%; font-size: 13px;">
                <tr>
                  <td style="color: #7A5B32; padding: 4px 0;"><strong>Order Reference:</strong></td>
                  <td style="text-align: right; color: #141210; font-weight: bold;">#${order.orderId}</td>
                </tr>
                <tr>
                  <td style="color: #7A5B32; padding: 4px 0;"><strong>Order Date:</strong></td>
                  <td style="text-align: right; color: #141210;">${order.date}</td>
                </tr>
                <tr>
                  <td style="color: #7A5B32; padding: 4px 0;"><strong>Fulfillment Status:</strong></td>
                  <td style="text-align: right; color: #047857; font-weight: bold;">${order.status || 'Aquatic & Craft Packing'}</td>
                </tr>
                <tr>
                  <td style="color: #7A5B32; padding: 4px 0;"><strong>Estimated Delivery:</strong></td>
                  <td style="text-align: right; color: #141210;">${order.estimatedDelivery || '3-5 Business Days'}</td>
                </tr>
                <tr>
                  <td style="color: #7A5B32; padding: 4px 0;"><strong>Delivery Region:</strong></td>
                  <td style="text-align: right; color: #141210;">${order.deliveryRegion || 'North'} Zone</td>
                </tr>
                <tr style="border-top: 1px dashed #D4AF78;">
                  <td style="color: #141210; padding: 10px 0 4px; font-size: 15px;"><strong>Total Amount:</strong></td>
                  <td style="text-align: right; color: #7A5B32; font-weight: 800; font-size: 17px; padding: 10px 0 4px;">${formatCurrency(order.total)}</td>
                </tr>
              </table>
            </div>

            <h3 style="font-size: 15px; color: #141210; margin: 0 0 12px;">Items Ordered</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>

            <div style="background: #EFE8DC; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
              <h4 style="margin: 0 0 6px; font-size: 13px; color: #141210;">Shipping Destination</h4>
              <p style="margin: 0; font-size: 12px; color: #5C4D3C; line-height: 1.5;">${customerAddress}</p>
            </div>

            <div style="text-align: center; margin-top: 28px;">
              <a href="https://wa.me/919341297124?text=Hi%20NP%20Atelier%2C%20I%20would%20like%20to%20track%20my%20order%20%23${order.orderId}" style="background: #047857; color: #FFFFFF; padding: 12px 28px; text-decoration: none; font-weight: bold; border-radius: 50px; font-size: 13px; display: inline-block;">
                Track Order on WhatsApp Concierge
              </a>
            </div>
          </div>

          <div style="background: #FAF6EF; padding: 16px; text-align: center; font-size: 11px; color: #5C4D3C; border-top: 1px solid #EFE8DC;">
            Need help? Reply directly to this email or reach us at <a href="mailto:npatelierindia@gmail.com" style="color: #7A5B32;">npatelierindia@gmail.com</a> • WhatsApp: +91 93412 97124
          </div>
        </div>
      `

      await transporter.sendMail({
        from: smtpFrom,
        to: customerEmail,
        subject: custSubject,
        html: custHtml,
      })
      results.customerSent = true
    } catch (err: any) {
      console.error('Customer order confirmation email error:', err.message)
      results.errors.push(`Customer email failed: ${err.message}`)
    }
  }

  return results
}

/**
 * Send inquiry / bespoke concierge email to Admin and acknowledgment to User
 */
export async function sendInquiryNotification(params: {
  name: string
  email: string
  phone?: string
  subject?: string
  message: string
  department?: string
}) {
  const { name, email, phone, subject, message, department } = params
  try {
    const adminHtml = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #FCF9F4; border: 1px solid #E5DCCF; border-radius: 14px; padding: 24px;">
        <h2 style="color: #141210; margin-top: 0;">New Atelier Concierge Inquiry</h2>
        <p><strong>From:</strong> ${name} (&lt;${email}&gt;)</p>
        <p><strong>Phone:</strong> ${phone || 'Not specified'}</p>
        <p><strong>Department:</strong> ${department || 'General Concierge'}</p>
        <p><strong>Subject:</strong> ${subject || 'Bespoke Custom Inquiry'}</p>
        <div style="background: #FAF6EF; border: 1px solid #E5DCCF; border-radius: 8px; padding: 16px; margin: 16px 0; font-size: 14px; line-height: 1.6;">
          ${message.replace(/\n/g, '<br>')}
        </div>
        <p style="font-size: 12px; color: #7A5B32;">You can reply directly to ${email} to assist the patron.</p>
      </div>
    `

    await transporter.sendMail({
      from: smtpFrom,
      to: adminEmail,
      replyTo: email,
      subject: `💌 Concierge Inquiry from ${name}: ${subject || 'Bespoke Request'}`,
      html: adminHtml,
    })
    return { success: true }
  } catch (err: any) {
    console.error('Inquiry email error:', err.message)
    return { success: false, error: err.message }
  }
}

/**
 * Send live order fulfillment status update email to customer
 */
export async function sendOrderStatusNotification(order: any, newStatus: string) {
  const customerEmail =
    order?.customer?.userEmail ||
    order?.customer?.email ||
    order?.customer?.userId ||
    ''

  const isRealCustomerEmail =
    customerEmail &&
    customerEmail.includes('@') &&
    customerEmail !== 'patron@npatelier.in' &&
    customerEmail !== 'whatsapp-order@npatelier.in'

  if (!isRealCustomerEmail) return { sent: false }

  const customerName = order?.customer?.fullName || order?.customer?.name || 'Valued Patron'

  try {
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #FCF9F4; border: 1px solid #E5DCCF; border-radius: 16px; overflow: hidden;">
        <div style="background: #141210; color: #FAF6EF; padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px; letter-spacing: 1px; color: #D4AF78;">NP ATELIER &amp; ACQUARIO</h1>
          <p style="margin: 6px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; opacity: 0.85;">Order Fulfillment Update</p>
        </div>
        <div style="padding: 28px 24px;">
          <h2 style="font-size: 18px; color: #141210; margin: 0 0 10px;">Hello ${customerName},</h2>
          <p style="font-size: 14px; color: #5C4D3C; line-height: 1.6; margin: 0 0 18px;">
            Your order <strong>#${order.orderId}</strong> has been updated to:
          </p>
          <div style="background: #EFE8DC; border: 1px solid #D4AF78; border-radius: 12px; padding: 14px 18px; text-align: center; margin-bottom: 22px;">
            <span style="font-size: 16px; font-weight: 800; color: #047857;">${newStatus}</span>
          </div>
          <div style="text-align: center;">
            <a href="https://wa.me/919341297124?text=Hi%20NP%20Atelier%2C%20checking%20update%20for%20order%20%23${order.orderId}" style="background: #047857; color: #FFFFFF; padding: 11px 24px; text-decoration: none; font-weight: bold; border-radius: 50px; font-size: 13px; display: inline-block;">
              Contact Concierge on WhatsApp
            </a>
          </div>
        </div>
      </div>
    `
    await transporter.sendMail({
      from: smtpFrom,
      to: customerEmail,
      subject: `📦 Order #${order.orderId} Update: ${newStatus}`,
      html,
    })
    return { sent: true }
  } catch (err: any) {
    console.error('Status update email error:', err.message)
    return { sent: false, error: err.message }
  }
}

/**
 * Send 6-digit Email Verification OTP when creating a new user account
 */
export async function sendSignupOtpEmail(toEmail: string, fullName: string, otp: string) {
  const firstName = (fullName || 'Patron').trim().split(/\s+/)[0] || 'Patron'
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #FCF9F4; border: 1px solid #E5DCCF; border-radius: 16px; overflow: hidden;">
      <div style="background: #141210; color: #FAF6EF; padding: 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 20px; letter-spacing: 1px; color: #D4AF78;">NP ATELIER &amp; ACQUARIO</h1>
        <p style="margin: 6px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; opacity: 0.85;">Email Verification Code</p>
      </div>
      <div style="padding: 28px 24px;">
        <h2 style="font-size: 18px; color: #141210; margin: 0 0 10px;">Hello ${firstName},</h2>
        <p style="font-size: 14px; color: #5C4D3C; line-height: 1.6; margin: 0 0 20px;">
          Use the verification code below to verify your email address and activate your NP Atelier account:
        </p>
        <div style="background: #EFE8DC; border: 1px solid #D4AF78; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 20px;">
          <span style="font-size: 30px; font-weight: 800; letter-spacing: 8px; color: #141210; font-family: monospace;">${otp}</span>
        </div>
        <p style="font-size: 12px; color: #7A5B32; margin: 0;">
          This OTP is valid for <strong>10 minutes</strong>. Once verified, we will email your Login ID and generated Password.
        </p>
      </div>
    </div>
  `

  await transporter.sendMail({
    from: smtpFrom,
    to: toEmail,
    subject: `🔐 Your NP Atelier Verification OTP: ${otp}`,
    html,
  })
  return { sent: true }
}

/**
 * Send Login ID & auto-generated Password after OTP verification succeeds
 */
export async function sendAccountCredentialsEmail(
  toEmail: string,
  fullName: string,
  generatedPassword: string
) {
  const firstName = (fullName || 'Patron').trim().split(/\s+/)[0] || 'Patron'
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #FCF9F4; border: 1px solid #E5DCCF; border-radius: 16px; overflow: hidden;">
      <div style="background: #141210; color: #FAF6EF; padding: 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 20px; letter-spacing: 1px; color: #D4AF78;">NP ATELIER &amp; ACQUARIO</h1>
        <p style="margin: 6px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; opacity: 0.85;">Welcome • Account Credentials</p>
      </div>
      <div style="padding: 28px 24px;">
        <h2 style="font-size: 18px; color: #141210; margin: 0 0 10px;">Welcome, ${firstName}!</h2>
        <p style="font-size: 14px; color: #5C4D3C; line-height: 1.6; margin: 0 0 20px;">
          Your email has been verified and your NP Atelier account is now active. Use the credentials below to sign in:
        </p>
        <div style="background: #EFE8DC; border: 1px solid #D4AF78; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
          <p style="margin: 0 0 10px; font-size: 13px; color: #5C4D3C;">
            <strong style="color: #7A5B32;">Login ID (Email):</strong><br/>
            <span style="font-size: 15px; font-weight: 700; color: #141210;">${toEmail}</span>
          </p>
          <p style="margin: 0; font-size: 13px; color: #5C4D3C;">
            <strong style="color: #7A5B32;">Password:</strong><br/>
            <span style="font-size: 18px; font-weight: 800; color: #141210; font-family: monospace; letter-spacing: 0.5px;">${generatedPassword}</span>
          </p>
        </div>
        <p style="font-size: 12px; color: #7A5B32; margin: 0;">
          Please keep these credentials safe for signing in to track your orders, wishlist, and checkout.
        </p>
      </div>
    </div>
  `

  await transporter.sendMail({
    from: smtpFrom,
    to: toEmail,
    subject: `✨ Welcome to NP Atelier — Your Account ID & Password`,
    html,
  })
  return { sent: true }
}
