import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest, verifyCsrf } from '@/lib/auth'
import { getProductName } from '@/lib/data'
import { getStore } from '@/lib/db'
import { requireDatabaseOrResponse } from '@/lib/db-guard'
import { sendOrderRejectedEmail } from '@/lib/email'
import { getPlanDefinition } from '@/lib/pricing'
import { adminRejectSchema, logInfo } from '@/lib/security'

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  const session = await getSessionFromRequest(req, 'admin')
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  if (!verifyCsrf(req, session)) {
    return NextResponse.json({ error: 'Invalid CSRF token.' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = adminRejectSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Enter a rejection reason.' },
      { status: 400 }
    )
  }

  const { id } = await context.params
  const store = getStore()
  const order = await store.getOrderById(id)
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  }

  if (order.status === 'active') {
    return NextResponse.json(
      { error: 'Cannot reject an already active order.' },
      { status: 409 }
    )
  }

  const updated = await store.updateOrder(order.id, {
    status: 'rejected',
    rejection_reason: parsed.data.reason,
    fulfilment_error: null,
    approved_by: session.email,
  })

  const plan = getPlanDefinition(order.product_slug, order.plan_code)
  await sendOrderRejectedEmail({
    to: order.customer_email,
    customerName: order.customer_name || 'Customer',
    productName: getProductName(order.product_slug),
    planName: plan?.name ?? order.plan_code,
    seats: order.seats,
    orderId: order.id,
    reason: parsed.data.reason,
  }).catch(() => undefined)

  logInfo('admin.order_rejected', { orderId: order.id })

  return NextResponse.json(
    {
      success: true,
      status: updated?.status ?? 'rejected',
      message: 'Order rejected and customer notified by email.',
    },
    { status: 200 }
  )
}
