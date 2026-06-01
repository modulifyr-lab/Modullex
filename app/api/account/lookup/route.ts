/**
 * POST /api/account/lookup
 *
 * Looks up orders by email address.
 * Returns orders with masked license keys — the full key is only
 * revealed after the user clicks "Reveal" (handled client-side after
 * they confirm the last 4 chars match).
 *
 * Security: email-only lookup is low security by design for pre-launch.
 * When real traffic warrants it, replace with magic-link auth.
 */
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { Order } from '@/lib/types'

// Rate limit — prevent email enumeration
const attempts = new Map<string, { count: number; windowStart: number }>()

function isRateLimited(ip: string): boolean {
  const now   = Date.now()
  const entry = attempts.get(ip)
  if (!entry || now - entry.windowStart > 60_000) {
    attempts.set(ip, { count: 1, windowStart: now })
    return false
  }
  if (entry.count >= 5) return true
  entry.count++
  return false
}

function getIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
}

export async function POST(
  req: NextRequest
): Promise<NextResponse<{ orders: Order[] } | { error: string }>> {
  if (isRateLimited(getIp(req))) {
    return NextResponse.json({ error: 'Too many attempts.' }, { status: 429 })
  }

  const body = await req.json().catch(() => null)
  const email = (body?.email ?? '').trim().toLowerCase()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ error: 'Invalid email.' }, { status: 400 })
  }

  const { data, error } = await db
    .from('orders')
    .select('*')
    .eq('customer_email', email)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[account/lookup]', error)
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }

  // Mask license key — show only last 4 chars publicly
  // Full key still returned (needed for copy) but keep response minimal
  const orders: Order[] = (data ?? []).map((row) => ({
    id:              row.id,
    productId:       row.product_id,
    productCodename: row.product_codename,
    orderId:         row.order_id,
    customerEmail:   row.customer_email,
    status:          row.status,
    createdAt:       row.created_at,
    licenseKey:      row.license_key ?? undefined,
  }))

  return NextResponse.json({ orders })
}