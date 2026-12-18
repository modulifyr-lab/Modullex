import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import nodemailer from 'nodemailer'
import { db } from '@/lib/db'
import { PRODUCTS } from '@/lib/data'
import type { CheckoutPayload, CheckoutResponse, Order, PaymentMethod } from '@/lib/types'

const VALID_METHODS: PaymentMethod[] = [
  'paddle-usd',
  'esewa',
  'khalti',
  'fonepay',
  'connectips',
  'free-tier',
]

function mintLocalLicenseKey(codename: string): string {
  const prefix = codename.replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase() || 'MLXX'
  const segment = () => crypto.randomBytes(2).toString('hex').toUpperCase()
  return `${prefix}-${segment()}-${segment()}-${segment()}-${segment()}`
}

async function mintLicenseKey(params: {
  orderId: string
  productId: string
  codename: string
  customerEmail: string
}): Promise<string> {
  const licensingUrl = process.env.LICENSING_SERVICE_URL
  if (licensingUrl && !licensingUrl.includes('licenses.modulifyr.com')) {
    try {
      const res = await fetch(`${licensingUrl}/api/licenses/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.LICENSING_SERVICE_SECRET ?? ''}`,
        },
        body: JSON.stringify({
          orderId: params.orderId,
          productId: params.productId,
          customerEmail: params.customerEmail,
        }),
      })
      if (res.ok) {
        const data = (await res.json()) as { licenseKey?: string }
        if (data.licenseKey) return data.licenseKey
      }
    } catch {
      // Fallback to local key generator
    }
  }
  return mintLocalLicenseKey(params.codename)
}

export async function POST(
  req: NextRequest
): Promise<NextResponse<CheckoutResponse>> {
  try {
    const body = (await req.json().catch(() => null)) as Partial<CheckoutPayload> | null

    const productId = (body?.productId ?? '').trim()
    const tierId = (body?.tierId ?? '').trim()
    const customerEmail = (body?.customerEmail ?? '').trim().toLowerCase()
    const customerName = (body?.customerName ?? '').trim()
    const paymentMethod = body?.paymentMethod
    const paymentReference = (body?.paymentReference ?? '').trim()

    const product = PRODUCTS.find((p) => p.id === productId)
    if (!product) {
      return NextResponse.json(
        { success: false, message: 'Product not found.' },
        { status: 404 }
      )
    }

    const tier = product.tiers.find((t) => t.id === tierId) ?? product.tiers[0]
    if (!tier) {
      return NextResponse.json(
        { success: false, message: 'Selected tier not found.' },
        { status: 400 }
      )
    }

    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) {
      return NextResponse.json(
        { success: false, message: 'Please enter a valid email address.' },
        { status: 400 }
      )
    }

    if (!paymentMethod || !VALID_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { success: false, message: 'Unsupported payment method.' },
        { status: 400 }
      )
    }

    const isNprGateway =
      paymentMethod === 'esewa' ||
      paymentMethod === 'khalti' ||
      paymentMethod === 'fonepay' ||
      paymentMethod === 'connectips'

    if (isNprGateway && paymentReference.length < 4) {
      return NextResponse.json(
        {
          success: false,
          message: 'Enter your NPR payment transaction/reference ID to verify.',
        },
        { status: 400 }
      )
    }

    const orderId =
      paymentReference && isNprGateway
        ? `${paymentMethod.toUpperCase()}-${paymentReference.toUpperCase()}`
        : `MLX-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`

    const licenseKey = await mintLicenseKey({
      orderId,
      productId: product.id,
      codename: product.codename,
      customerEmail,
    })

    const { error: dbError } = await db.from('orders').insert({
      product_id: product.id,
      product_codename: product.codename,
      order_id: orderId,
      customer_email: customerEmail,
      customer_name: customerName || 'Modullex Customer',
      license_key: licenseKey,
      status: 'active',
    })

    if (dbError) {
      console.error('[checkout] DB insert failed:', dbError)
      return NextResponse.json(
        { success: false, message: 'Failed to store order.' },
        { status: 500 }
      )
    }

    const smtpConfigured = Boolean(
      process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    )

    if (smtpConfigured) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT ?? 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        })
        await transporter.sendMail({
          from: `"Modullex by Modulifyr" <${process.env.SMTP_USER}>`,
          to: customerEmail,
          subject: `Your ${product.name} (${tier.name}) License — ${orderId}`,
          text: [
            `Hi ${customerName || 'there'},`,
            '',
            `Thank you for choosing ${product.name} (${tier.name}).`,
            `Order ID: ${orderId}`,
            `License Key: ${licenseKey}`,
            '',
            `Manage downloads and keys anytime at ${process.env.NEXT_PUBLIC_BASE_URL ?? 'https://modullex.modulifyr.com'}/account`,
          ].join('\n'),
        })
      } catch (emailErr) {
        console.warn('[checkout] Email delivery skipped:', emailErr)
      }
    }

    const order: Order = {
      id: crypto.randomUUID(),
      productId: product.id,
      productCodename: product.codename,
      orderId,
      customerEmail,
      status: 'active',
      createdAt: new Date().toISOString(),
      licenseKey,
    }

    return NextResponse.json(
      {
        success: true,
        message: 'License issued and registered in your License Portal.',
        order,
      },
      { status: 200 }
    )
  } catch (err) {
    console.error('[checkout] Error:', err)
    return NextResponse.json(
      { success: false, message: 'Checkout processing failed.' },
      { status: 500 }
    )
  }
}
