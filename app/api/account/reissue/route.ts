import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest, verifyCsrf } from '@/lib/auth'
import { getProductName } from '@/lib/data'
import { getStore } from '@/lib/db'
import { requireDatabaseOrResponse } from '@/lib/db-guard'
import { sendLicenseDeliveryEmail } from '@/lib/email'
import { ackLicense, LicenseServerError, reissueLicense } from '@/lib/license-server'
import { getPlanDefinition } from '@/lib/pricing'
import { logError, logInfo, reissueSchema } from '@/lib/security'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  const session = await getSessionFromRequest(req, 'account')
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  if (!verifyCsrf(req, session)) {
    return NextResponse.json({ error: 'Invalid CSRF token.' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = reissueSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid order ID.' }, { status: 400 })
  }

  const store = getStore()
  const order = await store.getOrderById(parsed.data.orderId)
  if (!order || order.customer_email.toLowerCase() !== session.email.toLowerCase()) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  }

  if (!order.license_id || order.status !== 'active') {
    return NextResponse.json(
      { error: 'Only active licenses can request a replacement key.' },
      { status: 409 }
    )
  }

  try {
    const eventId = `reissue:${order.id}:${order.license_id}`
    const reissued = await reissueLicense({
      external_ref: order.external_ref,
      event_id: eventId,
    })
    const plan = getPlanDefinition(order.product_slug, order.plan_code)

    // Email the new key BEFORE saving license_id so a retry with the same event_id returns the same key.
    await sendLicenseDeliveryEmail({
      to: order.customer_email,
      customerName: order.customer_name || 'Customer',
      productName: getProductName(order.product_slug),
      planName: plan?.name ?? order.plan_code,
      seats: order.seats,
      licenseKey: reissued.raw_key,
      orderId: order.id,
      expiresAt: reissued.expires_at ?? order.expires_at,
      updatesUntil: reissued.updates_until ?? order.updates_until,
      isReissue: true,
    })

    await store.updateOrder(order.id, {
      license_id: reissued.license_id,
      key_last4: reissued.key_last4,
      expires_at: reissued.expires_at ?? order.expires_at,
      updates_until: reissued.updates_until ?? order.updates_until,
    })

    await ackLicense(reissued.license_id)

    logInfo('account.license_reissued', { orderId: order.id })

    // NEVER return full license key in API response
    return NextResponse.json(
      {
        success: true,
        key_last4: reissued.key_last4,
        message:
          'A new license key has been emailed to you. Your previous key has been revoked and will stop working.',
      },
      { status: 200 }
    )
  } catch (err) {
    if (err instanceof LicenseServerError) {
      if (err.status === 409 && err.code === 'REISSUE_IN_PROGRESS') {
        return NextResponse.json(
          { error: 'A replacement key is already being issued. Please try again shortly.' },
          { status: 409 }
        )
      }
      if (
        err.status === 409 &&
        (err.code === 'LICENSE_REVOKED' || err.code === 'LICENSE_SUSPENDED')
      ) {
        return NextResponse.json(
          { error: 'This license cannot be reissued. Please contact support for help.' },
          { status: 409 }
        )
      }
      if (err.status === 429) {
        return NextResponse.json(
          { error: 'Reissue limit reached (maximum 3 per year). Contact support for help.' },
          { status: 429 }
        )
      }
    }
    logError('account.reissue_failed', { orderId: order.id })
    return NextResponse.json(
      { error: 'Could not issue a replacement key right now. Please try again later.' },
      { status: 502 }
    )
  }
}
