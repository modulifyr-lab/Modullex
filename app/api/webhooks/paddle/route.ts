import { NextRequest, NextResponse } from 'next/server'
import { getPaddleWebhookSecrets } from '@/lib/config'
import { getStore } from '@/lib/db'
import { handleDatabaseConfigError, requireDatabaseOrResponse } from '@/lib/db-guard'
import { sendOwnerFulfilmentFailedAlert } from '@/lib/email'
import { fulfilOrder } from '@/lib/fulfilment'
import { extendLicense, revokeLicense } from '@/lib/license-server'
import { getPlanDefinition, mapPaddlePriceId } from '@/lib/pricing'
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

function extractCustomerEmail(data: PaddleWebhookPayload['data']): string {
  const direct = data?.customer?.email?.trim()
  if (direct) return direct.toLowerCase()
  const customEmail = data?.custom_data?.customer_email ?? data?.custom_data?.email
  if (typeof customEmail === 'string' && customEmail.trim()) {
    return customEmail.trim().toLowerCase()
  }
  return ''
}

function extractCustomerName(data: PaddleWebhookPayload['data']): string {
  const direct = data?.customer?.name?.trim()
  if (direct) return direct
  const customName = data?.custom_data?.customer_name ?? data?.custom_data?.name
  if (typeof customName === 'string' && customName.trim()) {
    return customName.trim()
  }
  return ''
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

  try {
    if (eventType === 'transaction.completed') {
      const txId = (data.id ?? '').trim()
      const subId = (data.subscription_id ?? '').trim() || null
      const priceId = extractPriceId(data)
      const mapping = mapPaddlePriceId(priceId)

      if (!mapping) {
        const reason = 'Unrecognized Paddle price ID in transaction.completed.'
        logError('paddle.webhook.unknown_price', { eventType })
        await sendOwnerFulfilmentFailedAlert({
          orderId: txId || eventId,
          source: 'paddle_webhook',
          reason,
        }).catch(() => undefined)
        await store.releaseWebhookEvent(eventId)
        return NextResponse.json({ error: reason }, { status: 500 })
      }

      const plan = getPlanDefinition(mapping.productSlug, mapping.planCode)
      if (!plan) {
        await store.releaseWebhookEvent(eventId)
        return NextResponse.json({ error: 'Unknown plan configuration.' }, { status: 500 })
      }

      // Check if this transaction is already recorded (retry path)
      const existingByTx = txId ? await store.getOrderByPaddleTransactionId(txId) : null
      if (existingByTx && existingByTx.status === 'active') {
        await store.markWebhookEventDone(eventId)
        return NextResponse.json({ received: true, alreadyActive: true }, { status: 200 })
      }

      // Check if this is a subscription RENEWAL (existing active/past_due/canceled order for same subscription_id)
      if (!existingByTx && subId && mapping.interval !== 'one_time') {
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
      const email = extractCustomerEmail(data) || existingByTx?.customer_email || ''
      const customerName = extractCustomerName(data) || existingByTx?.customer_name || ''

      const order =
        existingByTx ??
        (await store.createOrder({
          external_ref: txId ? `paddle:${txId}` : `paddle:${eventId}`,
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
          customer_name: customerName || 'Customer',
          customer_email: email,
          paddle_transaction_id: txId || null,
          paddle_subscription_id: subId,
          paddle_customer_id: data.customer_id ?? null,
          paddle_price_id: priceId,
        }))

      if (!email) {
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
        order: { ...order, customer_email: email },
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

    if (eventType === 'adjustment.created') {
      const action = (data.action ?? '').toLowerCase()
      const status = (data.status ?? '').toLowerCase()
      const isApprovedRefund =
        action === 'refund' && (status === 'approved' || status === 'completed')

      if (isApprovedRefund) {
        const txId = (data.transaction_id ?? '').trim()
        const subId = (data.subscription_id ?? '').trim()
        const order =
          (txId ? await store.getOrderByPaddleTransactionId(txId) : null) ??
          (subId ? await store.getOrderByPaddleSubscriptionId(subId) : null)

        if (order) {
          await revokeLicense({
            external_ref: order.external_ref,
            reason: 'Paddle refund approved',
          })
          await store.updateOrder(order.id, {
            status: 'revoked',
            fulfilment_error: null,
          })
          logInfo('paddle.webhook.refund_revoked', { orderId: order.id })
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
    await store.releaseWebhookEvent(eventId)
    return NextResponse.json({ error: 'Webhook fulfilment failed.' }, { status: 500 })
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}
