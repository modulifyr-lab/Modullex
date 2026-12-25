// ─────────────────────────────────────────────
// Modullex — Order Fulfilment Orchestrator
// Issue license via service API -> email full key -> ack -> mark active.
// Never stores plaintext license key in the DB or returns it in API responses.
// ─────────────────────────────────────────────

import { getProductName } from './data'
import { getStore } from './db'
import { sendLicenseDeliveryEmail, sendOwnerFulfilmentFailedAlert } from './email'
import { ackLicense, issueLicense, type LicenseTerm } from './license-server'
import { getPlanDefinition } from './pricing'
import { logError, logInfo } from './security'
import type { OrderRecord } from './types'

export interface FulfilmentResult {
  ok: boolean
  order: OrderRecord | null
  error?: string
}

export function buildLicenseTerm(order: OrderRecord): LicenseTerm {
  if (order.billing_model === 'one-time' || order.billing_interval === 'one_time') {
    const plan = getPlanDefinition(order.product_slug, order.plan_code)
    return { perpetual: true, updates_months: plan?.updatesMonths ?? 12 }
  }
  return {
    interval: order.billing_interval === 'year' ? 'year' : 'month',
    count: 1,
  }
}

export async function fulfilOrder(params: {
  order: OrderRecord
  source: 'admin_approve' | 'paddle_webhook'
  approvedBy?: string
}): Promise<FulfilmentResult> {
  const store = getStore()
  const { order, source, approvedBy } = params

  if (!order.customer_email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(order.customer_email)) {
    const reason = 'Missing or invalid customer email address.'
    const updated = await store.updateOrder(order.id, {
      status: 'fulfilment_failed',
      fulfilment_error: reason,
    })
    await sendOwnerFulfilmentFailedAlert({ orderId: order.id, source, reason }).catch(() => undefined)
    logError('fulfilment.missing_email', { orderId: order.id, source })
    return { ok: false, order: updated, error: reason }
  }

  const plan = getPlanDefinition(order.product_slug, order.plan_code)
  const productName = getProductName(order.product_slug)
  const planName = plan?.name ?? order.plan_code
  const term = buildLicenseTerm(order)

  try {
    // 1. Issue license on the license server (idempotent on external_ref)
    const issued = await issueLicense({
      product_slug: order.product_slug,
      plan_code: order.plan_code,
      customer: {
        name: order.customer_name || order.customer_email,
        email: order.customer_email,
      },
      external_ref: order.external_ref,
      seats: order.seats,
      term,
    })

    const expiresAt = issued.expires_at !== undefined ? issued.expires_at : order.expires_at
    const updatesUntil =
      issued.updates_until !== undefined ? issued.updates_until : order.updates_until

    // 2. If license already existed and no raw_key was returned, it was already delivered:
    //    save license_id and key_last4, finish the order, and send no email.
    if (issued.already_existed && !issued.raw_key) {
      const finalized = await store.updateOrder(order.id, {
        status: 'active',
        license_id: issued.license_id,
        key_last4: issued.key_last4,
        expires_at: expiresAt,
        updates_until: updatesUntil,
        fulfilment_error: null,
        rejection_reason: null,
        approved_at: new Date().toISOString(),
        approved_by: approvedBy ?? order.approved_by ?? source,
      })
      logInfo('fulfilment.succeeded', {
        orderId: order.id,
        source,
        product: order.product_slug,
        alreadyExisted: true,
      })
      return { ok: true, order: finalized }
    }

    if (!issued.raw_key) {
      throw new Error('License server returned no license key for delivery.')
    }

    // 3. Persist non-sensitive license metadata immediately (never plaintext key)
    await store.updateOrder(order.id, {
      license_id: issued.license_id,
      key_last4: issued.key_last4,
      expires_at: expiresAt,
      updates_until: updatesUntil,
    })

    // 4. Deliver full key strictly via email
    await sendLicenseDeliveryEmail({
      to: order.customer_email,
      customerName: order.customer_name || 'Customer',
      productName,
      planName,
      seats: order.seats,
      licenseKey: issued.raw_key,
      orderId: order.id,
      expiresAt,
      updatesUntil,
    })

    // 5. Acknowledge delivery on license server
    await ackLicense(issued.license_id)

    // 6. Mark order active
    const finalized = await store.updateOrder(order.id, {
      status: 'active',
      license_id: issued.license_id,
      key_last4: issued.key_last4,
      expires_at: expiresAt,
      updates_until: updatesUntil,
      fulfilment_error: null,
      rejection_reason: null,
      approved_at: new Date().toISOString(),
      approved_by: approvedBy ?? order.approved_by ?? source,
    })

    logInfo('fulfilment.succeeded', { orderId: order.id, source, product: order.product_slug })
    return { ok: true, order: finalized }
  } catch (err) {
    const reason =
      err instanceof Error
        ? err.message.slice(0, 300)
        : 'Unexpected error during license fulfilment.'

    const failed = await store.updateOrder(order.id, {
      status: 'fulfilment_failed',
      fulfilment_error: reason,
    })

    await sendOwnerFulfilmentFailedAlert({ orderId: order.id, source, reason }).catch(() => undefined)
    logError('fulfilment.failed', { orderId: order.id, source, reason })
    return { ok: false, order: failed, error: reason }
  }
}

/**
 * Strips any sensitive fields before returning an order record from an API route.
 */
export function serializeOrderForAccount(order: OrderRecord) {
  return {
    id: order.id,
    external_ref: order.external_ref,
    product_slug: order.product_slug,
    plan_code: order.plan_code,
    billing_model: order.billing_model,
    billing_interval: order.billing_interval,
    seats: order.seats,
    status: order.status,
    amount: order.amount,
    currency: order.currency,
    payment_method: order.payment_method,
    key_last4: order.key_last4,
    license_id: order.license_id,
    expires_at: order.expires_at,
    updates_until: order.updates_until,
    rejection_reason: order.rejection_reason,
    created_at: order.created_at,
    updated_at: order.updated_at,
    has_paddle_receipt: Boolean(order.paddle_transaction_id),
  }
}
