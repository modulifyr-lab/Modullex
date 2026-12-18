/**
 * POST /api/webhooks/paddle
 *
 * Receives Paddle Billing events and fulfils orders.
 *
 * Configure in Paddle Dashboard → Developer Tools → Notifications:
 *   URL:    https://modullex.modulifyr.com/api/webhooks/paddle
 *   Events: transaction.completed, adjustment.created
 *   ✓ Enable "Include sensitive fields" so customer.email is in the payload
 *
 * Signature format:  Paddle-Signature: ts={timestamp};h1={hmac_hex}
 * Signed payload:    {timestamp}:{rawBody}
 * Algorithm:         HMAC-SHA256
 */
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import nodemailer from 'nodemailer'
import { db } from '@/lib/db'
import { getProductByPriceId } from '@/lib/data'

// ── Signature verification ────────────────────────────────────────────────

function verifyPaddleSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.PADDLE_WEBHOOK_SECRET ?? ''
  if (!secret) {
    console.error('[paddle/webhook] PADDLE_WEBHOOK_SECRET not set')
    return false
  }

  // Signature header: "ts=1234567890;h1=abc123..."
  // May have multiple h1 values if rotating secrets: "ts=...;h1=...;h1=..."
  const parts     = signature.split(';')
  const tsPart    = parts.find((p) => p.startsWith('ts='))
  const h1Parts   = parts.filter((p) => p.startsWith('h1='))

  if (!tsPart || h1Parts.length === 0) return false

  const timestamp     = tsPart.slice(3)
  const signedPayload = `${timestamp}:${rawBody}`

  const computed = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('hex')

  // Check against all h1 values (handles secret rotation)
  return h1Parts.some((h1Part) => {
    const received = h1Part.slice(3)
    try {
      return crypto.timingSafeEqual(
        Buffer.from(computed, 'hex'),
        Buffer.from(received, 'hex')
      )
    } catch {
      return false
    }
  })
}

// ── Fetch customer email from Paddle API (fallback if not in webhook payload) ──

async function fetchCustomerEmail(customerId: string): Promise<string | null> {
  const apiKey = process.env.PADDLE_API_KEY
  if (!apiKey) return null

  try {
    const res = await fetch(`https://api.paddle.com/customers/${customerId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    })
    if (!res.ok) return null
    const data = await res.json()
    return data?.data?.email ?? null
  } catch {
    return null
  }
}

// ── Main handler ──────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  const rawBody   = await req.text()
  const signature = req.headers.get('paddle-signature') ?? ''

  if (!verifyPaddleSignature(rawBody, signature)) {
    console.error('[paddle/webhook] Signature verification failed')
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  interface PaddleWebhookEvent {
    event_type: string
    data: {
      id?: string
      customer_id?: string
      items?: Array<{ price_id: string }>
      customer?: { email?: string; name?: string }
      action?: string
      status?: string
      transaction_id?: string
    }
  }

  let event: PaddleWebhookEvent
  try {
    event = JSON.parse(rawBody) as PaddleWebhookEvent
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const eventType = event.event_type

  // ── transaction.completed → fulfil order ─────────────────────────────
  if (eventType === 'transaction.completed') {
    const txn         = event.data
    const txnId       = txn.id as string              // e.g. "txn_01abc..."
    const customerId  = txn.customer_id as string
    const items       = txn.items as Array<{ price_id: string }>

    // customer.email is present when "Include sensitive fields" is enabled
    // on the Paddle notification destination. Fallback to API call if not.
    let customerEmail: string | null =
      (txn.customer?.email as string | undefined) ?? null
    let customerName: string =
      (txn.customer?.name as string | undefined) ?? ''

    if (!customerEmail) {
      customerEmail = await fetchCustomerEmail(customerId)
    }

    if (!customerEmail) {
      console.error(`[paddle/webhook] No email for transaction ${txnId}`)
      // Still return 200 so Paddle doesn't retry — log for manual follow-up
      return NextResponse.json({ received: true, warning: 'no_email' })
    }

    // Idempotency — Paddle retries on timeout
    const { data: existing } = await db
      .from('orders')
      .select('id')
      .eq('order_id', txnId)
      .single()

    if (existing) {
      return NextResponse.json({ received: true })
    }

    // Match purchased price to our product
    const priceId = items?.[0]?.price_id
    const product = priceId ? getProductByPriceId(priceId) : undefined

    if (!product) {
      console.warn(`[paddle/webhook] Unknown price_id: ${priceId}`)
      return NextResponse.json({ received: true })
    }

    // Call licensing service to mint the key
    const licenseKey = await createLicenseKey({
      orderId:       txnId,
      productId:     product.id,
      customerEmail,
    })

    // Store order
    const { error: dbError } = await db.from('orders').insert({
      product_id:       product.id,
      product_codename: product.codename,
      order_id:         txnId,
      customer_email:   customerEmail,
      customer_name:    customerName,
      license_key:      licenseKey,
      status:           'active',
    })

    if (dbError) {
      console.error('[paddle/webhook] DB insert failed:', dbError)
      return NextResponse.json({ error: 'DB error' }, { status: 500 })
    }

    if (licenseKey) {
      try {
        await sendLicenseEmail({
          to:             customerEmail,
          name:           customerName,
          licenseKey,
          productCode:    product.codename,
          productName:    product.name ?? product.codename,
          txnId,
          maxActivations: product.maxActivations ?? 2,
        })
      } catch (err) {
        console.error('[paddle/webhook] Email failed:', err)
      }
    }

    console.log(`[paddle/webhook] Fulfilled ${txnId} → ${licenseKey ?? 'pending'}`)
  }

  // ── adjustment.created → refund ──────────────────────────────────────
  if (eventType === 'adjustment.created') {
    const adj = event.data
    // Only act on approved refunds
    if (adj.action === 'refund' && adj.status === 'approved') {
      const txnId = adj.transaction_id as string

      await db
        .from('orders')
        .update({ status: 'refunded' })
        .eq('order_id', txnId)

      await revokeLicense(txnId)
      console.log(`[paddle/webhook] Refund approved for ${txnId}`)
    }
  }

  return NextResponse.json({ received: true })
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}

// ── Licensing service calls ───────────────────────────────────────────────

async function createLicenseKey(params: {
  orderId: string; productId: string; customerEmail: string
}): Promise<string | null> {
  const url = process.env.LICENSING_SERVICE_URL
  if (!url) return null
  try {
    const res = await fetch(`${url}/api/licenses/create`, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${process.env.LICENSING_SERVICE_SECRET ?? ''}`,
      },
      body: JSON.stringify(params),
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.licenseKey ?? null
  } catch {
    return null
  }
}

async function revokeLicense(orderId: string): Promise<void> {
  const url = process.env.LICENSING_SERVICE_URL
  if (!url) return
  try {
    await fetch(`${url}/api/licenses/revoke`, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${process.env.LICENSING_SERVICE_SECRET ?? ''}`,
      },
      body: JSON.stringify({ orderId }),
    })
  } catch (err) {
    console.error('[paddle/webhook] Revoke failed:', err)
  }
}

// ── License email ─────────────────────────────────────────────────────────

interface LicenseEmailParams {
  to: string; name: string; licenseKey: string
  productCode: string; productName: string
  txnId: string; maxActivations: number
}

async function sendLicenseEmail(p: LicenseEmailParams) {
  const transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port:   Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })

  const first      = p.name?.split(' ')[0]
  const greeting   = first ? `Hi ${first},` : 'Hi,'
  const base       = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://modullex.modulifyr.com'
  const accountUrl = `${base}/account`

  await transporter.sendMail({
    from:    `"Modullex by Modulifyr" <${process.env.SMTP_USER}>`,
    to:      p.to,
    subject: `Your ${p.productName} license — ${p.txnId}`,
    text: [
      greeting, '',
      `Your purchase of ${p.productName} is confirmed.`, '',
      'LICENSE KEY', p.licenseKey, '',
      `Activates on up to ${p.maxActivations} machines.`,
      `License portal: ${accountUrl}`, '',
      'How to activate:',
      '1. Download from your license portal',
      '2. Launch the app — enter your key when prompted',
      '3. Click Activate', '',
      'Questions? hello@modulifyr.com',
    ].join('\n'),
    html: `
<!DOCTYPE html><html><body style="margin:0;padding:0;background:#080808;">
<div style="font-family:'JetBrains Mono',monospace;background:#0D0D0D;color:#F5F5F5;
            padding:48px;max-width:600px;margin:0 auto;border:1px solid #242424;">
  <p style="color:#2FB8C8;font-size:9px;letter-spacing:3px;margin:0 0 40px;text-transform:uppercase;">
    Modullex by Modulifyr — License Delivery
  </p>
  <p style="font-size:14px;line-height:1.7;margin:0 0 24px;">${greeting}</p>
  <p style="font-size:13px;line-height:1.75;color:#8A8A8A;margin:0 0 36px;">
    Your purchase of <strong style="color:#F5F5F5;">${p.productName}</strong>
    (${p.productCode}) is confirmed.
  </p>
  <div style="background:#141414;border:1px solid rgba(47,184,200,0.25);padding:32px;margin-bottom:36px;">
    <p style="color:#8A8A8A;font-size:9px;letter-spacing:3px;margin:0 0 14px;text-transform:uppercase;">License Key</p>
    <p style="font-size:20px;letter-spacing:0.14em;color:#F5B52E;margin:0;word-break:break-all;">${p.licenseKey}</p>
  </div>
  <div style="margin-bottom:36px;">
    <p style="color:#8A8A8A;font-size:9px;letter-spacing:3px;margin:0 0 16px;text-transform:uppercase;">How to Activate</p>
    <ol style="margin:0;padding-left:20px;color:#6A6A6A;font-size:12px;line-height:2.2;">
      <li>Go to your <a href="${accountUrl}" style="color:#2FB8C8;text-decoration:none;">license portal</a> and download</li>
      <li>Launch the app and enter your key when prompted</li>
      <li>Click Activate</li>
    </ol>
  </div>
  <p style="font-size:11px;color:#3A3A3A;line-height:1.8;margin:0 0 8px;">
    Activates on up to ${p.maxActivations} machines. · Transaction: ${p.txnId}
  </p>
  <hr style="border:none;border-top:1px solid #1A1A1A;margin:32px 0 24px;">
  <p style="font-size:10px;color:#2A2A2A;line-height:2;margin:0;">
    Modullex · A division of Modulifyr · modullex.modulifyr.com<br>
    Birtamode, Jhapa, Nepal<br>
    <a href="mailto:hello@modulifyr.com" style="color:#2A2A2A;">hello@modulifyr.com</a>
  </p>
</div></body></html>`,
  })
}