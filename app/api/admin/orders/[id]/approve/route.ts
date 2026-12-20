import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest, verifyCsrf } from '@/lib/auth'
import { getStore } from '@/lib/db'
import { requireDatabaseOrResponse } from '@/lib/db-guard'
import { fulfilOrder } from '@/lib/fulfilment'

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

  const { id } = await context.params
  const store = getStore()
  const order = await store.getOrderById(id)
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  }

  if (order.status === 'active') {
    return NextResponse.json(
      { success: true, status: 'active', message: 'Order is already active.' },
      { status: 200 }
    )
  }

  if (order.status !== 'pending_payment' && order.status !== 'fulfilment_failed') {
    return NextResponse.json(
      { error: `Cannot approve an order in status "${order.status}".` },
      { status: 409 }
    )
  }

  const result = await fulfilOrder({
    order,
    source: 'admin_approve',
    approvedBy: session.email,
  })

  if (!result.ok) {
    return NextResponse.json(
      {
        success: false,
        status: 'fulfilment_failed',
        message: 'Fulfilment failed and order has been marked for retry.',
        error: result.error ?? 'Fulfilment error.',
      },
      { status: 502 }
    )
  }

  // Never return full license key in API response
  return NextResponse.json(
    {
      success: true,
      status: 'active',
      key_last4: result.order?.key_last4 ?? null,
      license_id: result.order?.license_id ?? null,
      message: 'License issued, emailed to customer, and acknowledged.',
    },
    { status: 200 }
  )
}
