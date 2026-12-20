import { NextRequest, NextResponse } from 'next/server'
import { getConfiguredNprGateways, isFoundingOfferEnabled, STOCKBILL_FOUNDING_LIMIT } from '@/lib/config'
import { getProductName } from '@/lib/data'
import { DuplicatePaymentReferenceError, getStore } from '@/lib/db'
import { handleDatabaseConfigError, requireDatabaseOrResponse } from '@/lib/db-guard'
import { sendCustomerPendingOrderEmail, sendOwnerNewOrderAlert } from '@/lib/email'
import {
  computeExpectedPrice,
  formatMoney,
  getPlanDefinition,
  normalizeProductSlug,
} from '@/lib/pricing'
import { getClientIp, hashForKey, logError, logInfo, nprCheckoutSchema } from '@/lib/security'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  try {
    const ip = getClientIp(req)
    const store = getStore()

    // DB-backed IP rate limit (max 6 checkout submissions per 15 min per IP)
    const ipAllowed = await store.checkRateLimit(`checkout:ip:${hashForKey(ip)}`, 6, 900)
    if (!ipAllowed) {
      return NextResponse.json(
        { success: false, message: 'Too many order submissions. Please wait a few minutes and try again.' },
        { status: 429 }
      )
    }

    const rawBody = await req.json().catch(() => null)
    const parsed = nprCheckoutSchema.safeParse(rawBody)
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? 'Invalid order details.'
      return NextResponse.json({ success: false, message: firstError }, { status: 400 })
    }

    const data = parsed.data

    // DB-backed email rate limit (max 4 checkout submissions per 15 min per email)
    const emailAllowed = await store.checkRateLimit(
      `checkout:email:${hashForKey(data.customerEmail)}`,
      4,
      900
    )
    if (!emailAllowed) {
      return NextResponse.json(
        { success: false, message: 'Too many order attempts for this email. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    // Ensure selected NPR gateway is actually configured
    const configuredGateways = getConfiguredNprGateways()
    const gateway = configuredGateways.find((g) => g.id === data.paymentMethod)
    if (!gateway) {
      return NextResponse.json(
        { success: false, message: 'Selected payment method is not currently available.' },
        { status: 400 }
      )
    }

    const productSlug = normalizeProductSlug(data.productSlug)
    if (!productSlug) {
      return NextResponse.json({ success: false, message: 'Unknown product.' }, { status: 400 })
    }

    const plan = getPlanDefinition(productSlug, data.planCode)
    if (!plan) {
      return NextResponse.json({ success: false, message: 'Invalid plan for this product.' }, { status: 400 })
    }

    let foundingRemaining = 0
    if (productSlug === 'stockbill' && isFoundingOfferEnabled()) {
      const used = await store.countFoundingStockbillOrders()
      foundingRemaining = Math.max(0, STOCKBILL_FOUNDING_LIMIT - used)
    }

    const expectedPrice = computeExpectedPrice({
      productSlug,
      planCode: plan.planCode,
      interval: data.interval,
      currency: 'NPR',
      foundingRemaining,
    })

    if (!expectedPrice) {
      return NextResponse.json(
        { success: false, message: 'Invalid billing interval for the selected plan.' },
        { status: 400 }
      )
    }

    const order = await store.createOrder({
      product_slug: productSlug,
      plan_code: plan.planCode,
      billing_model: expectedPrice.model,
      billing_interval: expectedPrice.interval,
      seats: plan.seats,
      status: 'pending_payment',
      amount: expectedPrice.amount,
      currency: 'NPR',
      payment_method: data.paymentMethod,
      payment_reference: data.paymentReference,
      customer_name: data.customerName,
      customer_email: data.customerEmail,
      business_name: data.businessName || null,
      phone: data.phone || null,
      is_founding: expectedPrice.isFounding,
    })

    const productName = getProductName(productSlug)
    const amountLabel = formatMoney(order.amount, 'NPR')

    // Best-effort emails (order is already safely stored as pending_payment)
    await Promise.allSettled([
      sendCustomerPendingOrderEmail({
        to: order.customer_email,
        customerName: order.customer_name,
        productName,
        planName: plan.name,
        seats: order.seats,
        amountLabel,
        paymentMethodLabel: gateway.label,
        orderId: order.id,
      }),
      sendOwnerNewOrderAlert({
        orderId: order.id,
        productName,
        planName: plan.name,
        seats: order.seats,
        amountLabel,
        paymentMethodLabel: gateway.label,
        paymentReference: data.paymentReference,
        customerName: order.customer_name,
        customerEmail: order.customer_email,
      }),
    ])

    logInfo('checkout.npr_pending_created', {
      orderId: order.id,
      product: productSlug,
      plan: plan.planCode,
      method: data.paymentMethod,
    })

    // NEVER return a license key from checkout
    return NextResponse.json(
      {
        success: true,
        orderId: order.id,
        status: 'pending_payment',
        amount: order.amount,
        currency: 'NPR',
        message:
          'Order request received. Your payment is pending manual verification. Once confirmed against our receiving account, your license key will be emailed to you.',
      },
      { status: 201 }
    )
  } catch (err) {
    const dbErr = handleDatabaseConfigError(err)
    if (dbErr) return dbErr

    if (err instanceof DuplicatePaymentReferenceError) {
      return NextResponse.json(
        {
          success: false,
          message: 'This payment reference has already been submitted. Please contact support if you need help.',
        },
        { status: 409 }
      )
    }

    logError('checkout.error', { error: err instanceof Error ? err.message : 'unknown' })
    return NextResponse.json(
      { success: false, message: 'Could not submit your order right now. Please try again.' },
      { status: 500 }
    )
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}
