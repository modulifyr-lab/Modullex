import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { getStore } from '@/lib/db'
import { requireDatabaseOrResponse } from '@/lib/db-guard'
import { serializeOrderForAccount } from '@/lib/fulfilment'
import { lookupLicenses, type LicenseSummary } from '@/lib/license-server'
import { fetchReleasesManifest } from '@/lib/releases'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  const session = await getSessionFromRequest(req, 'account')
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  const store = getStore()
  const orders = await store.listOrdersByEmail(session.email)

  const licensesByRef = new Map<string, LicenseSummary>()
  const licensesById = new Map<string, LicenseSummary>()
  let licenseLookupUnavailable = false

  try {
    const summaries = await lookupLicenses({ email: session.email })
    for (const s of summaries) {
      if (s.external_ref) licensesByRef.set(s.external_ref, s)
      if (s.license_id) licensesById.set(s.license_id, s)
    }
  } catch {
    licenseLookupUnavailable = true
  }

  const releases = await fetchReleasesManifest().catch(() => ({ products: {} }))

  const items = orders.map((order) => {
    const summary =
      licensesByRef.get(order.external_ref) ??
      (order.license_id ? licensesById.get(order.license_id) : undefined)

    return {
      ...serializeOrderForAccount(order),
      key_last4: summary?.key_last4 ?? order.key_last4,
      seats_used: summary?.seats_used ?? null,
      seats_total: summary?.max_activations ?? order.seats,
      license_status: summary?.status ?? null,
      activations: (summary?.activations ?? []).map((a) => ({
        device_name: a.device_name ?? 'Activated computer',
        platform: a.platform ?? null,
        last_seen_at: a.last_seen_at ?? null,
      })),
    }
  })

  return NextResponse.json(
    {
      email: session.email,
      orders: items,
      releases: releases.products,
      licenseLookupUnavailable,
    },
    { status: 200 }
  )
}
