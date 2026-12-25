import { NextRequest, NextResponse } from 'next/server'
import { getPaddleWebhookSecrets } from '@/lib/config'
import { getStore } from '@/lib/db'
import { handleDatabaseConfigError, requireDatabaseOrResponse } from '@/lib/db-guard'
import { sendOwnerFulfilmentFailedAlert } from '@/lib/email'
import { fulfilOrder } from '@/lib/fulfilment'
import { extendLicense, revokeLicense } from '@/lib/license-server'
import {
  getPlanDefinition,
  mapPaddlePriceId,
  normalizeProductSlug,
  type BillingInterval,
  type PaddlePriceMapping,
  type PlanCode,
  type ProductSlug,
} from '@/lib/pricing'
import { logError, logInfo, logWarn, verifyPaddleSignature } from '@/lib/security'

interface PaddleWebhookPayload {
  event_id?: string
  event_type?: string
  data?: {
    id?: string
    status?: string
    action?: string
    subscription_id?: string | null
    transaction_id?: string | null
    customer_id?: string | null
    billing_period?: {
      starts_at?: string | null
      ends_at?: string | null
    } | null
    currency_code?: string
    details?: {
      totals?: {
        total?: string
      }
    }
    customer?: {
      email?: string
      name?: string
    }
    custom_data?: Record<string, unknown>
    items?: Array<{
      price?: {
        id?: string
        unit_price?: {
          amount?: string
          currency_code?: string
        }
      }
      price_id?: string
      quantity?: number
    }>
  }
}

function readCustomString(data: PaddleWebhookPayload['data'], keys: string[]): string {
  const custom = data?.custom_data
  if (!custom) return ''
  for (const key of keys) {
    const val = custom[key]
    if (typeof val === 'string' && val.trim()) {
      return val.trim()
    }
  }
  return ''
}

function normalizeBillingInterval(raw: string): BillingInterval | null {
  const v = raw.trim().toLowerCase()
  if (v === 'one_time' || v === 'one-time' || v === 'onetime') return 'one_time'
  if (v === 'month' || v === 'monthly') return 'month'
  if (v === 'year' || v === 'yearly' || v === 'annual') return 'year'
  return null
}

function resolveMappingFromWebhook(
  data: PaddleWebhookPayload['data'],
  priceId: string
): PaddlePriceMapping | null {
  const rawProduct = readCustomString(data, ['product', 'product_slug'])
  const rawPlan = readCustomString(data, ['plan', 'plan_code'])
  const rawBilling = readCustomString(data, ['billing', 'interval'])

  if (rawProduct || rawPlan) {
    const productSlug = normalizeProductSlug(rawProduct)
    const plan = productSlug ? getPlanDefinition(productSlug, rawPlan) : null
    if (productSlug && plan) {
      const interval = rawBilling
        ? normalizeBillingInterval(rawBilling)
        : plan.model === 'one-time'
          ? 'one_time'
          : mapPaddlePriceId(priceId)?.interval ?? null

      if (interval) {
        const validForModel =
          (plan.model === 'one-time' && interval === 'one_time') ||
          (plan.model === 'subscription' && (interval === 'month' || interval === 'year'))
        if (validForModel) {
          return {
            productSlug,
            planCode: plan.planCode,
            interval,
          }
        }
      }
    }
    // If custom_data explicitly carried an unknown product/plan, do not silently guess a different plan
    return null
  }

  return mapPaddlePriceId(priceId)
}

function extractCustomerEmail(data: PaddleWebhookPayload['data']): string {
  const direct = data?.customer?.email?.trim()
  if (direct) return direct.toLowerCase()
  const customEmail = readCustomString(data, ['customer_email', 'email'])
  return customEmail ? customEmail.toLowerCase() : ''
}

function extractCustomerName(data: PaddleWebhookPayload['data']): string {
  const direct = data?.customer?.name?.trim()
  if (direct) return direct
  return readCustomString(data, ['customer_name', 'name'])
}

function extractOrderRef(data: PaddleWebhookPayload['data']): string {
  return readCustomString(data, ['order_ref'])
}

function extractPriceId(data: PaddleWebhookPayload['data']): string {
  const first = data?.items?.[0]
  return (first?.price?.id ?? first?.price_id ?? '').trim()
}

function extractAmountUsd(data: PaddleWebhookPayload['data']): number {
  const totalStr = data?.details?.totals?.total ?? data?.items?.[0]?.price?.unit_price?.amount ?? '0'
  const cents = Number.parseInt(String(totalStr), 10)
  if (!Number.isFinite(cents) || cents < 0) return 0
  return Math.round(cents) / 100
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  const rawBody = await req.text()
  const signatureHeader = req.headers.get('paddle-signature')
  const secrets = getPaddleWebhookSecrets()

  const verification = verifyPaddleSignature({
    rawBody,
    signatureHeader,
    secrets,
  })

  if (!verification.valid) {
    logWarn('paddle.webhook.invalid_signature', { reason: verification.reason ?? 'unknown' })
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 })
  }

  let payload: PaddleWebhookPayload
  try {
    payload = JSON.parse(rawBody) as PaddleWebhookPayload
  } catch {
    return NextResponse.json({ error: 'Malformed JSON.' }, { status: 400 })
  }

  const eventId = (payload.event_id ?? '').trim()
  const eventType = (payload.event_type ?? '').trim()
  const data = payload.data ?? {}

  if (!eventId || !eventType) {
    return NextResponse.json({ error: 'Missing event_id or event_type.' }, { status: 400 })
  }

  let store
  try {
    store = getStore()
  } catch (err) {
    const dbErr = handleDatabaseConfigError(err)
    if (dbErr) return dbErr
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }

  // Deduplicate event_id using unique constraint
  let claimed: boolean
  try {
    claimed = await store.claimWebhookEvent(eventId, 'paddle', eventType)
  } catch (err) {
    logError('paddle.webhook.claim_error', { error: err instanceof Error ? err.message : 'db' })
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }

  if (!claimed) {
    logInfo('paddle.webhook.duplicate_ignored', { eventType })
    return NextResponse.json({ received: true, duplicate: true }, { status: 200 })
  }

  let claimedRefundKey = ''
  try {
    if (eventType === 'transaction.completed') {
      const txId = (data.id ?? '').trim()
      const subId = (data.subscription_id ?? '').trim() || null
      const priceId = extractPriceId(data)
      const orderRef = extractOrderRef(data)
      const email = extractCustomerEmail(data)
      const customerName = extractCustomerName(data)
      const mapping = resolveMappingFromWebhook(data, priceId)

      const existingByTx = txId ? await store.getOrderByPaddleTransactionId(txId) : null
      const existingByRef = !existingByTx && orderRef ? await store.getOrderByExternalRef(orderRef) : null
      const existingOrder = existingByTx ?? existingByRef

      if (existingOrder && existingOrder.status === 'active') {
        await store.markWebhookEventDone(eventId)
        return NextResponse.json({ received: true, alreadyActive: true }, { status: 200 })
      }

      // Missing or unknown plan MUST be saved as needs_manual_review (HTTP 200) so payment is never lost
      if (!mapping) {
        const rawProduct = readCustomString(data, ['product', 'product_slug']) || 'unknown'
        const rawPlan = readCustomString(data, ['plan', 'plan_code']) || 'UNKNOWN'
        const reason = 'Missing or unrecognized plan mapping — needs manual review.'
        logWarn('paddle.webhook.needs_manual_review', {
          eventType,
          hasCustomProduct: Boolean(readCustomString(data, ['product', 'product_slug'])),
          hasCustomPlan: Boolean(readCustomString(data, ['plan', 'plan_code'])),
        })

        let reviewOrder = existingOrder
        if (reviewOrder) {
          reviewOrder =
            (await store.updateOrder(reviewOrder.id, {
              status: 'needs_manual_review',
              fulfilment_error: reason,
              paddle_transaction_id: txId || reviewOrder.paddle_transaction_id,
              paddle_subscription_id: subId ?? reviewOrder.paddle_subscription_id,
              paddle_customer_id: data.customer_id ?? reviewOrder.paddle_customer_id,
              paddle_price_id: priceId || reviewOrder.paddle_price_id,
            })) ?? reviewOrder
        } else {
          reviewOrder = await store.createOrder({
            external_ref: orderRef || (txId ? `paddle:${txId}` : `paddle:${eventId}`),
            product_slug: rawProduct as ProductSlug,
            plan_code: rawPlan as PlanCode,
            billing_model: 'one-time',
            billing_interval: 'one_time',
            seats: 1,
            status: 'needs_manual_review',
            amount: extractAmountUsd(data),
            currency: 'USD',
            payment_method: 'paddle',
            payment_reference: txId || eventId,
            customer_name: customerName || 'Customer',
            customer_email: email,
            paddle_transaction_id: txId || null,
            paddle_subscription_id: subId,
            paddle_customer_id: data.customer_id ?? null,
            paddle_price_id: priceId || null,
          })
          await store.updateOrder(reviewOrder.id, { fulfilment_error: reason })
        }

        await sendOwnerFulfilmentFailedAlert({
          orderId: reviewOrder.id,
          source: 'paddle_webhook',
          reason,
        }).catch(() => undefined)

        await store.markWebhookEventDone(eventId)
        return NextResponse.json(
          { received: true, status: 'needs_manual_review', orderId: reviewOrder.id },
          { status: 200 }
        )
      }

      const plan = getPlanDefinition(mapping.productSlug, mapping.planCode)
      if (!plan) {
        await store.markWebhookEventDone(eventId)
        return NextResponse.json(
          { received: true, status: 'needs_manual_review' },
          { status: 200 }
        )
      }

      // Check if this is a subscription RENEWAL (existing active/past_due/canceled order for same subscription_id)
      if (!existingOrder && subId && mapping.interval !== 'one_time') {
        const parentOrder = await store.getOrderByPaddleSubscriptionId(subId)
        if (parentOrder && (parentOrder.license_id || parentOrder.external_ref)) {
          await extendLicense({
            external_ref: parentOrder.external_ref,
            license_id: parentOrder.license_id ?? undefined,
            event_id: eventId,
            interval: mapping.interval === 'year' ? 'year' : 'month',
            count: 1,
            expires_at: data.billing_period?.ends_at ?? undefined,
          })

          await store.updateOrder(parentOrder.id, {
            status: 'active',
            expires_at: data.billing_period?.ends_at ?? parentOrder.expires_at,
            fulfilment_error: null,
          })

          await store.markWebhookEventDone(eventId)
          logInfo('paddle.webhook.subscription_renewed', { orderId: parentOrder.id })
          return NextResponse.json({ received: true, renewed: true }, { status: 200 })
        }
      }

      // First purchase (or retry of previously failed transaction.completed)
      const resolvedEmail = email || existingOrder?.customer_email || ''
      const resolvedName = customerName || existingOrder?.customer_name || ''

      const order = existingOrder
        ? ((await store.updateOrder(existingOrder.id, {
            paddle_transaction_id: txId || existingOrder.paddle_transaction_id,
            paddle_subscription_id: subId ?? existingOrder.paddle_subscription_id,
            paddle_customer_id: data.customer_id ?? existingOrder.paddle_customer_id,
            paddle_price_id: priceId || existingOrder.paddle_price_id,
          })) ?? existingOrder)
        : await store.createOrder({
            external_ref: orderRef || (txId ? `paddle:${txId}` : `paddle:${eventId}`),
            product_slug: mapping.productSlug,
            plan_code: mapping.planCode,
            billing_model: plan.model,
            billing_interval: mapping.interval,
            seats: plan.seats,
            status: 'pending_payment',
            amount: extractAmountUsd(data),
            currency: 'USD',
            payment_method: 'paddle',
            payment_reference: txId || eventId,
            customer_name: resolvedName || 'Customer',
            customer_email: resolvedEmail,
            paddle_transaction_id: txId || null,
            paddle_subscription_id: subId,
            paddle_customer_id: data.customer_id ?? null,
            paddle_price_id: priceId,
          })

      if (!resolvedEmail) {
        const reason = 'Paddle transaction.completed is missing customer email.'
        await store.updateOrder(order.id, {
          status: 'fulfilment_failed',
          fulfilment_error: reason,
        })
        await sendOwnerFulfilmentFailedAlert({
          orderId: order.id,
          source: 'paddle_webhook',
          reason,
        }).catch(() => undefined)
        await store.releaseWebhookEvent(eventId)
        return NextResponse.json({ error: reason }, { status: 500 })
      }

      const result = await fulfilOrder({
        order: { ...order, customer_email: resolvedEmail },
        source: 'paddle_webhook',
        approvedBy: 'paddle',
      })

      if (!result.ok) {
        // Release event lock so Paddle retries can re-run fulfilment idempotently
        await store.releaseWebhookEvent(eventId)
        return NextResponse.json({ error: 'Fulfilment failed; retry required.' }, { status: 502 })
      }

      await store.markWebhookEventDone(eventId)
      return NextResponse.json({ received: true, fulfilled: true }, { status: 200 })
    }

    if (eventType === 'subscription.canceled' || eventType === 'subscription.past_due') {
      const subId = (data.id ?? data.subscription_id ?? '').trim()
      if (subId) {
        const order = await store.getOrderByPaddleSubscriptionId(subId)
        if (order) {
          // Do NOT revoke immediately; record status so access ends cleanly per period
          await store.updateOrder(order.id, {
            status: eventType === 'subscription.canceled' ? 'canceled' : 'past_due',
          })
          logInfo('paddle.webhook.subscription_status_updated', {
            orderId: order.id,
            eventType,
          })
        }
      }
      await store.markWebhookEventDone(eventId)
      return NextResponse.json({ received: true }, { status: 200 })
    }

    if (eventType === 'adjustment.created' || eventType === 'adjustment.updated') {
      const action = (data.action ?? '').toLowerCase()
      const status = (data.status ?? '').toLowerCase()
      const isApprovedRefund =
        action === 'refund' && (status === 'approved' || status === 'completed')

      if (isApprovedRefund) {
        const txId = (data.transaction_id ?? '').trim()
        const subId = (data.subscription_id ?? '').trim()
        const adjustmentId = (data.id ?? '').trim()
        const order =
          (txId ? await store.getOrderByPaddleTransactionId(txId) : null) ??
          (subId ? await store.getOrderByPaddleSubscriptionId(subId) : null)

        if (order) {
          if (order.status === 'revoked') {
            await store.markWebhookEventDone(eventId)
            return NextResponse.json({ received: true, alreadyRevoked: true }, { status: 200 })
          }

          if (adjustmentId) {
            const refundKey = `refund:${adjustmentId}`
            const claimedRefund = await store.claimWebhookEvent(
              refundKey,
              'paddle',
              'adjustment.refund'
            )
            if (!claimedRefund) {
              logInfo('paddle.webhook.duplicate_refund_ignored', {
                orderId: order.id,
                eventType,
              })
              await store.markWebhookEventDone(eventId)
              return NextResponse.json({ received: true, duplicateRefund: true }, { status: 200 })
            }
            claimedRefundKey = refundKey
          }

          await revokeLicense({
            external_ref: order.external_ref,
            reason: 'Paddle refund approved',
          })
          await store.updateOrder(order.id, {
            status: 'revoked',
            fulfilment_error: null,
          })
          if (claimedRefundKey) {
            await store.markWebhookEventDone(claimedRefundKey)
            claimedRefundKey = ''
          }
          logInfo('paddle.webhook.refund_revoked', { orderId: order.id, eventType })
        }
      }
      await store.markWebhookEventDone(eventId)
      return NextResponse.json({ received: true }, { status: 200 })
    }

    // Acknowledge other Paddle events cleanly
    await store.markWebhookEventDone(eventId)
    return NextResponse.json({ received: true, ignored: true }, { status: 200 })
  } catch (err) {
    const reason = err instanceof Error ? err.message.slice(0, 250) : 'Webhook processing error'
    logError('paddle.webhook.processing_failed', { eventType, reason })
    await sendOwnerFulfilmentFailedAlert({
      orderId: eventId,
      source: 'paddle_webhook',
      reason,
    }).catch(() => undefined)
    if (claimedRefundKey) {
      await store.releaseWebhookEvent(claimedRefundKey)
    }
    await store.releaseWebhookEvent(eventId)
    return NextResponse.json({ error: 'Webhook fulfilment failed.' }, { status: 500 })
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}
