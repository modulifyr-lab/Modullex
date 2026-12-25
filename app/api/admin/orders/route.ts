import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { getStore } from '@/lib/db'
import { requireDatabaseOrResponse } from '@/lib/db-guard'
import type { OrderStatus } from '@/lib/types'

const VALID_STATUSES: OrderStatus[] = [
  'pending_payment',
  'needs_manual_review',
  'fulfilment_failed',
  'active',
  'rejected',
  'past_due',
  'canceled',
  'revoked',
]

export async function GET(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  const session = await getSessionFromRequest(req, 'admin')
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  const rawStatus = req.nextUrl.searchParams.get('status') ?? ''
  const statusFilter = VALID_STATUSES.includes(rawStatus as OrderStatus)
    ? (rawStatus as OrderStatus)
    : undefined

  const store = getStore()
  const orders = await store.listOrders(statusFilter)

  // Guarantee no plaintext license keys ever leave admin list API
  const safeOrders = orders.map((o) => ({
    id: o.id,
    external_ref: o.external_ref,
    product_slug: o.product_slug,
    plan_code: o.plan_code,
    billing_model: o.billing_model,
    billing_interval: o.billing_interval,
    seats: o.seats,
    status: o.status,
    amount: o.amount,
    currency: o.currency,
    payment_method: o.payment_method,
    payment_reference: o.payment_reference,
    customer_name: o.customer_name,
    customer_email: o.customer_email,
    business_name: o.business_name,
    phone: o.phone,
    license_id: o.license_id,
    key_last4: o.key_last4,
    expires_at: o.expires_at,
    updates_until: o.updates_until,
    rejection_reason: o.rejection_reason,
    fulfilment_error: o.fulfilment_error,
    is_founding: o.is_founding,
    created_at: o.created_at,
    updated_at: o.updated_at,
    approved_at: o.approved_at,
    approved_by: o.approved_by,
  }))

  return NextResponse.json({ orders: safeOrders }, { status: 200 })
}
