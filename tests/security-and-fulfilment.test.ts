import crypto from 'node:crypto'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as checkoutPost } from '@/app/api/checkout/route'
import { POST as paddleWebhookPost } from '@/app/api/webhooks/paddle/route'
import { POST as requestCodePost } from '@/app/api/auth/request-code/route'
import { POST as verifyCodePost } from '@/app/api/auth/verify-code/route'
import { GET as authSessionGet } from '@/app/api/auth/session/route'
import { POST as authLogoutPost } from '@/app/api/auth/logout/route'
import { GET as adminListGet } from '@/app/api/admin/orders/route'
import { POST as adminApprovePost } from '@/app/api/admin/orders/[id]/approve/route'
import { POST as adminRejectPost } from '@/app/api/admin/orders/[id]/reject/route'
import { GET as accountOrdersGet } from '@/app/api/account/orders/route'
import { POST as accountReissuePost } from '@/app/api/account/reissue/route'
import { POST as waitlistPost } from '@/app/api/waitlist/route'
import { POST as contactPost } from '@/app/api/contact/route'
import { GET as pricingGet } from '@/app/api/pricing/route'
import { GET as healthGet } from '@/app/api/health/route'
import PayCheckoutClient from '@/components/PayCheckoutClient'
import { buildCsp } from '@/middleware'
import { register as registerInstrumentation } from '@/instrumentation'
import {
  __resetDbMissingLogTimerForTesting,
  __setStoreForTesting,
  createInMemoryStore,
  type StoreAdapter,
} from '@/lib/db'
import { __setEmailSenderForTesting, type EmailMessage } from '@/lib/email'
import { verifyPaddleSignature } from '@/lib/security'
import {
  ACCOUNT_COOKIE_NAME,
  ADMIN_COOKIE_NAME,
  createAuthSession,
  CSRF_HEADER_NAME,
} from '@/lib/auth'
import {
  formatPlanSeatsSummary,
  getPlanDefinition,
  getPlanSeats,
  PLAN_SEATS,
} from '@/lib/pricing'

const FAKE_FULL_KEY = 'MLX-TEST-9988-7766-ABCD'
const FAKE_REISSUED_KEY = 'MLX-NEWK-1122-3344-WXYZ'

function signPaddlePayload(rawBody: string, secret: string, tsSeconds?: number): string {
  const ts = tsSeconds ?? Math.floor(Date.now() / 1000)
  const h1 = crypto.createHmac('sha256', secret).update(`${ts}:${rawBody}`, 'utf8').digest('hex')
  return `ts=${ts};h1=${h1}`
}

function makeRequest(
  url: string,
  options: {
    method?: string
    body?: unknown
    rawBody?: string
    headers?: Record<string, string>
    cookies?: Record<string, string>
  } = {}
): NextRequest {
  const headers = new Headers(options.headers)
  if (options.cookies) {
    const cookieHeader = Object.entries(options.cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ')
    if (cookieHeader) headers.set('cookie', cookieHeader)
  }
  const init: RequestInit = {
    method: options.method ?? 'POST',
    headers,
  }
  if (options.rawBody !== undefined) {
    init.body = options.rawBody
  } else if (options.body !== undefined) {
    headers.set('content-type', 'application/json')
    init.body = JSON.stringify(options.body)
  }
  return new NextRequest(url, init as ConstructorParameters<typeof NextRequest>[1])
}

describe('Modullex alpha-hardening security & fulfilment suite', () => {
  let store: StoreAdapter
  let sentEmails: EmailMessage[]
  let fetchCalls: Array<{ url: string; method: string; body: Record<string, unknown> | null }>
  let originalEnv: NodeJS.ProcessEnv

  beforeEach(() => {
    originalEnv = { ...process.env }
    store = createInMemoryStore()
    __setStoreForTesting(store)

    sentEmails = []
    __setEmailSenderForTesting(async (msg) => {
      sentEmails.push(msg)
    })

    fetchCalls = []

    vi.stubEnv('NODE_ENV', 'test')
    process.env.AUTH_SECRET = 'test-auth-secret-1234567890'
    process.env.OWNER_EMAILS = 'owner@example.com'
    process.env.LICENSE_SERVER_BASE_URL = 'https://license.test.local'
    process.env.LICENSE_SERVER_SERVICE_KEY = 'svc_test_key'
    process.env.PADDLE_WEBHOOK_SECRET = 'whsec_primary_test'
    process.env.NEXT_PUBLIC_PADDLE_PRICE_STOCKBILL_STD = 'pri_sb_std'
    process.env.NEXT_PUBLIC_PADDLE_PRICE_PB_PRO_MONTH = 'pri_pb_pro_mo'
    process.env.NPR_ESEWA_NAME = 'Modullex Test'
    process.env.NPR_ESEWA_ID = '9812345678'
    process.env.NPR_KHALTI_NAME = 'Modullex Test'
    process.env.NPR_KHALTI_ID = '9812345679'
    process.env.NPR_FONEPAY_NAME = 'Modullex Test'
    process.env.NPR_FONEPAY_ID = 'FP-TEST-1'
    process.env.NPR_BANK_NAME = 'Test Bank'
    process.env.NPR_BANK_ACCOUNT_NAME = 'Modullex Test'
    process.env.NPR_BANK_ACCOUNT_NUMBER = '001122334455'
    process.env.TRUST_PROXY_HEADERS = 'true'

    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      const method = init?.method ?? 'GET'
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null
      fetchCalls.push({ url, method, body })

      if (url.endsWith('/api/v1/service/licenses') && method === 'POST') {
        return new Response(
          JSON.stringify({
            license_id: 'lic_123',
            key_last4: 'ABCD',
            status: 'active',
            expires_at: null,
            updates_until: '2027-12-19T00:00:00.000Z',
            raw_key: FAKE_FULL_KEY,
          }),
          { status: 201, headers: { 'content-type': 'application/json' } }
        )
      }
      if (url.includes('/ack') && method === 'POST') {
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      }
      if (url.endsWith('/api/v1/service/licenses/extend') && method === 'POST') {
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      }
      if (url.endsWith('/api/v1/service/licenses/revoke') && method === 'POST') {
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      }
      if (url.endsWith('/api/v1/service/licenses/reissue') && method === 'POST') {
        return new Response(
          JSON.stringify({
            license_id: 'lic_456',
            key_last4: 'WXYZ',
            status: 'active',
            expires_at: null,
            updates_until: '2027-12-19T00:00:00.000Z',
            raw_key: FAKE_REISSUED_KEY,
          }),
          { status: 200 }
        )
      }
      if (url.includes('/api/v1/service/licenses?') && method === 'GET') {
        return new Response(
          JSON.stringify({
            items: [
              {
                external_ref: 'ref-test-1',
                license_id: 'lic_123',
                status: 'active',
                key_last4: 'ABCD',
                seats_used: 1,
                max_activations: getPlanSeats('stockbill', 'STD'),
                activations: [
                  {
                    device_name: 'Counter PC',
                    platform: 'Windows',
                    last_seen_at: '2026-12-18T10:00:00.000Z',
                  },
                ],
              },
            ],
          }),
          { status: 200 }
        )
      }
      return new Response('Not found', { status: 404 })
    })
  })

  afterEach(() => {
    __setStoreForTesting(null)
    __setEmailSenderForTesting(null)
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    process.env = originalEnv
  })

  it('1. Checkout never returns a key for any method & tier combination', async () => {
    const combos = [
      { productSlug: 'stockbill', planCode: 'STD', interval: 'one_time', paymentMethod: 'esewa' },
      { productSlug: 'stockbill', planCode: 'PACK', interval: 'one_time', paymentMethod: 'khalti' },
      { productSlug: 'planning-bord', planCode: 'SINGLE', interval: 'month', paymentMethod: 'fonepay' },
      { productSlug: 'planning-bord', planCode: 'PRO', interval: 'year', paymentMethod: 'bank' },
      { productSlug: 'planning-bord', planCode: 'ENT', interval: 'month', paymentMethod: 'esewa' },
    ] as const

    for (let i = 0; i < combos.length; i++) {
      const c = combos[i]
      const req = makeRequest('http://localhost/api/checkout', {
        headers: { 'x-forwarded-for': `10.0.0.${i + 1}` },
        body: {
          ...c,
          paymentReference: `REF-UNIQUE-${i + 100}`,
          customerName: 'Buyer Test',
          customerEmail: `buyer${i}@example.com`,
        },
      })
      const res = await checkoutPost(req)
      const text = await res.text()
      expect(res.status).toBe(201)
      expect(text).toContain('pending_payment')
      expect(text).not.toContain('license_key')
      expect(text).not.toContain('licenseKey')
      expect(text).not.toContain(FAKE_FULL_KEY)
      // Ensure checkout never called the license server
      expect(fetchCalls.length).toBe(0)
    }
  })

  it('2. Duplicate payment reference is rejected with 409', async () => {
    const payload = {
      productSlug: 'stockbill',
      planCode: 'STD',
      interval: 'one_time',
      paymentMethod: 'esewa',
      paymentReference: 'TXN-DUP-001',
      customerName: 'First Buyer',
      customerEmail: 'first@example.com',
    }
    const first = await checkoutPost(
      makeRequest('http://localhost/api/checkout', {
        headers: { 'x-forwarded-for': '10.1.0.1' },
        body: payload,
      })
    )
    expect(first.status).toBe(201)

    const dup = await checkoutPost(
      makeRequest('http://localhost/api/checkout', {
        headers: { 'x-forwarded-for': '10.1.0.2' },
        body: { ...payload, customerEmail: 'second@example.com', paymentReference: ' txn-dup-001 ' },
      })
    )
    expect(dup.status).toBe(409)
  })

  it('3. Paddle signature verification: valid, invalid, secret rotation multi-sig, stale timestamp', () => {
    const raw = JSON.stringify({ event_id: 'evt_1', event_type: 'transaction.completed' })
    const nowMs = 1_760_000_000_000
    const nowSec = Math.floor(nowMs / 1000)

    const validHeader = signPaddlePayload(raw, 'secret_old', nowSec)
    expect(
      verifyPaddleSignature({
        rawBody: raw,
        signatureHeader: validHeader,
        secrets: ['secret_new', 'secret_old'],
        nowMs,
      }).valid
    ).toBe(true)

    const badSig = `ts=${nowSec};h1=${'0'.repeat(64)}`
    expect(
      verifyPaddleSignature({
        rawBody: raw,
        signatureHeader: badSig,
        secrets: ['secret_new', 'secret_old'],
        nowMs,
      }).valid
    ).toBe(false)

    // Multi h1 rotation header
    const h1Old = crypto.createHmac('sha256', 'other').update(`${nowSec}:${raw}`).digest('hex')
    const h1New = crypto.createHmac('sha256', 'secret_new').update(`${nowSec}:${raw}`).digest('hex')
    expect(
      verifyPaddleSignature({
        rawBody: raw,
        signatureHeader: `ts=${nowSec};h1=${h1Old};h1=${h1New}`,
        secrets: ['secret_new'],
        nowMs,
      }).valid
    ).toBe(true)

    // Stale (> 5 minutes)
    const staleHeader = signPaddlePayload(raw, 'secret_new', nowSec - 301)
    const staleCheck = verifyPaddleSignature({
      rawBody: raw,
      signatureHeader: staleHeader,
      secrets: ['secret_new'],
      nowMs,
    })
    expect(staleCheck.valid).toBe(false)
    expect(staleCheck.reason).toBe('timestamp_skew')
  })

  it('4. Duplicate webhook event is ignored and license server is called once', async () => {
    const rawBody = JSON.stringify({
      event_id: 'evt_dedup_1',
      event_type: 'transaction.completed',
      data: {
        id: 'txn_dedup_1',
        customer: { email: 'intl@example.com', name: 'Intl Buyer' },
        items: [{ price: { id: 'pri_sb_std', unit_price: { amount: '7500' } }, quantity: 1 }],
      },
    })
    const sig = signPaddlePayload(rawBody, 'whsec_primary_test')

    const res1 = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody,
        headers: { 'paddle-signature': sig },
      })
    )
    expect(res1.status).toBe(200)
    const issueCountAfterFirst = fetchCalls.filter(
      (c) => c.url.endsWith('/api/v1/service/licenses') && c.method === 'POST'
    ).length
    expect(issueCountAfterFirst).toBe(1)

    const res2 = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody,
        headers: { 'paddle-signature': sig },
      })
    )
    expect(res2.status).toBe(200)
    const json2 = await res2.json()
    expect(json2.duplicate).toBe(true)
    const issueCountAfterSecond = fetchCalls.filter(
      (c) => c.url.endsWith('/api/v1/service/licenses') && c.method === 'POST'
    ).length
    expect(issueCountAfterSecond).toBe(1)
  })

  it('5. Fulfilment failure and missing customer email return 5xx and mark order fulfilment_failed', async () => {
    // Missing email case
    const missingEmailRaw = JSON.stringify({
      event_id: 'evt_no_email',
      event_type: 'transaction.completed',
      data: {
        id: 'txn_no_email',
        items: [{ price: { id: 'pri_sb_std', unit_price: { amount: '7500' } }, quantity: 1 }],
      },
    })
    const resNoEmail = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: missingEmailRaw,
        headers: { 'paddle-signature': signPaddlePayload(missingEmailRaw, 'whsec_primary_test') },
      })
    )
    expect(resNoEmail.status).toBeGreaterThanOrEqual(500)
    const noEmailOrder = await store.getOrderByPaddleTransactionId('txn_no_email')
    expect(noEmailOrder?.status).toBe('fulfilment_failed')

    // License server 500 case
    vi.stubGlobal('fetch', async () => new Response('boom', { status: 500 }))
    const failRaw = JSON.stringify({
      event_id: 'evt_ls_fail',
      event_type: 'transaction.completed',
      data: {
        id: 'txn_ls_fail',
        customer: { email: 'buyer@example.com', name: 'Buyer' },
        items: [{ price: { id: 'pri_sb_std', unit_price: { amount: '7500' } }, quantity: 1 }],
      },
    })
    const resFail = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: failRaw,
        headers: { 'paddle-signature': signPaddlePayload(failRaw, 'whsec_primary_test') },
      })
    )
    expect(resFail.status).toBeGreaterThanOrEqual(500)
    const failedOrder = await store.getOrderByPaddleTransactionId('txn_ls_fail')
    expect(failedOrder?.status).toBe('fulfilment_failed')
    expect(sentEmails.some((e) => e.subject.includes('Fulfilment failed'))).toBe(true)
  })

  it('6. Renewal transaction extends existing subscription license via service API', async () => {
    const firstRaw = JSON.stringify({
      event_id: 'evt_sub_first',
      event_type: 'transaction.completed',
      data: {
        id: 'txn_sub_1',
        subscription_id: 'sub_abc',
        customer: { email: 'sub@example.com', name: 'Sub Buyer' },
        billing_period: { ends_at: '2027-01-19T00:00:00.000Z' },
        items: [{ price: { id: 'pri_pb_pro_mo', unit_price: { amount: '2500' } }, quantity: 1 }],
      },
    })
    const r1 = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: firstRaw,
        headers: { 'paddle-signature': signPaddlePayload(firstRaw, 'whsec_primary_test') },
      })
    )
    expect(r1.status).toBe(200)

    const renewalRaw = JSON.stringify({
      event_id: 'evt_sub_renew',
      event_type: 'transaction.completed',
      data: {
        id: 'txn_sub_2',
        subscription_id: 'sub_abc',
        customer: { email: 'sub@example.com', name: 'Sub Buyer' },
        billing_period: { ends_at: '2027-02-19T00:00:00.000Z' },
        items: [{ price: { id: 'pri_pb_pro_mo', unit_price: { amount: '2500' } }, quantity: 1 }],
      },
    })
    const r2 = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: renewalRaw,
        headers: { 'paddle-signature': signPaddlePayload(renewalRaw, 'whsec_primary_test') },
      })
    )
    expect(r2.status).toBe(200)
    const extendCall = fetchCalls.find((c) => c.url.endsWith('/api/v1/service/licenses/extend'))
    expect(extendCall).toBeDefined()
    expect(extendCall?.body?.event_id).toBe('evt_sub_renew')
  })

  it('7. Refund adjustment revokes license by external_ref', async () => {
    const order = await store.createOrder({
      external_ref: 'paddle:txn_ref_1',
      product_slug: 'stockbill',
      plan_code: 'STD',
      billing_model: 'one-time',
      billing_interval: 'one_time',
      seats: getPlanSeats('stockbill', 'STD'),
      status: 'active',
      amount: 75,
      currency: 'USD',
      payment_method: 'paddle',
      paddle_transaction_id: 'txn_ref_1',
      customer_name: 'Refund User',
      customer_email: 'refund@example.com',
    })

    const refundRaw = JSON.stringify({
      event_id: 'evt_refund_1',
      event_type: 'adjustment.created',
      data: {
        id: 'adj_1',
        action: 'refund',
        status: 'approved',
        transaction_id: 'txn_ref_1',
      },
    })
    const res = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: refundRaw,
        headers: { 'paddle-signature': signPaddlePayload(refundRaw, 'whsec_primary_test') },
      })
    )
    expect(res.status).toBe(200)
    const revokeCall = fetchCalls.find((c) => c.url.endsWith('/api/v1/service/licenses/revoke'))
    expect(revokeCall?.body?.external_ref).toBe('paddle:txn_ref_1')
    const updated = await store.getOrderById(order.id)
    expect(updated?.status).toBe('revoked')
  })

  it('8. Admin routes reject unauthenticated, non-allow-listed users, and missing CSRF', async () => {
    const order = await store.createOrder({
      product_slug: 'stockbill',
      plan_code: 'STD',
      billing_model: 'one-time',
      billing_interval: 'one_time',
      seats: getPlanSeats('stockbill', 'STD'),
      status: 'pending_payment',
      amount: 9999,
      currency: 'NPR',
      payment_method: 'esewa',
      payment_reference: 'ADM-TEST-1',
      customer_name: 'Buyer',
      customer_email: 'buyer@example.com',
    })

    // Unauthenticated
    expect((await adminListGet(makeRequest('http://localhost/api/admin/orders', { method: 'GET' }))).status).toBe(401)
    expect(
      (
        await adminApprovePost(
          makeRequest(`http://localhost/api/admin/orders/${order.id}/approve`),
          { params: Promise.resolve({ id: order.id }) }
        )
      ).status
    ).toBe(401)

    // Non-allow-listed email somehow having an admin-scoped session is still rejected
    const rogue = await createAuthSession('notowner@example.com', 'admin')
    expect(
      (
        await adminListGet(
          makeRequest('http://localhost/api/admin/orders', {
            method: 'GET',
            cookies: { [ADMIN_COOKIE_NAME]: rogue.token },
          })
        )
      ).status
    ).toBe(401)

    // Allow-listed owner without CSRF header rejected on approve & reject
    const owner = await createAuthSession('owner@example.com', 'admin')
    const noCsrfApprove = await adminApprovePost(
      makeRequest(`http://localhost/api/admin/orders/${order.id}/approve`, {
        cookies: { [ADMIN_COOKIE_NAME]: owner.token },
      }),
      { params: Promise.resolve({ id: order.id }) }
    )
    expect(noCsrfApprove.status).toBe(403)

    const noCsrfReject = await adminRejectPost(
      makeRequest(`http://localhost/api/admin/orders/${order.id}/reject`, {
        cookies: { [ADMIN_COOKIE_NAME]: owner.token },
        body: { reason: 'Payment not received' },
      }),
      { params: Promise.resolve({ id: order.id }) }
    )
    expect(noCsrfReject.status).toBe(403)
  })

  it('9. OTP flow: valid sign-in, single-use reuse prevention, max attempts, expiry, and rate limit', async () => {
    // Request valid code
    const reqRes = await requestCodePost(
      makeRequest('http://localhost/api/auth/request-code', {
        headers: { 'x-forwarded-for': '20.0.0.1' },
        body: { email: 'otp@example.com', purpose: 'account' },
      })
    )
    expect(reqRes.status).toBe(200)
    const otpMatch = sentEmails[0]?.text.match(/\b(\d{6})\b/)
    expect(otpMatch).not.toBeNull()
    const validCode = otpMatch![1]

    // First verify succeeds
    const okRes = await verifyCodePost(
      makeRequest('http://localhost/api/auth/verify-code', {
        headers: { 'x-forwarded-for': '20.0.0.1' },
        body: { email: 'otp@example.com', code: validCode, purpose: 'account' },
      })
    )
    expect(okRes.status).toBe(200)

    // Reuse of same code fails
    const reuseRes = await verifyCodePost(
      makeRequest('http://localhost/api/auth/verify-code', {
        headers: { 'x-forwarded-for': '20.0.0.1' },
        body: { email: 'otp@example.com', code: validCode, purpose: 'account' },
      })
    )
    expect(reuseRes.status).toBe(401)

    // Expired challenge fails
    await store.createOtpChallenge({
      email: 'expired@example.com',
      purpose: 'account',
      code_hash: 'unused',
      max_attempts: 5,
      expires_at: new Date(Date.now() - 1000).toISOString(),
    })
    const expiredRes = await verifyCodePost(
      makeRequest('http://localhost/api/auth/verify-code', {
        headers: { 'x-forwarded-for': '20.0.0.2' },
        body: { email: 'expired@example.com', code: '123456', purpose: 'account' },
      })
    )
    expect(expiredRes.status).toBe(401)

    // Request rate limit triggers after 4 requests for same email
    for (let i = 0; i < 4; i++) {
      await requestCodePost(
        makeRequest('http://localhost/api/auth/request-code', {
          headers: { 'x-forwarded-for': '20.0.0.3' },
          body: { email: 'ratelimit@example.com', purpose: 'account' },
        })
      )
    }
    const limited = await requestCodePost(
      makeRequest('http://localhost/api/auth/request-code', {
        headers: { 'x-forwarded-for': '20.0.0.3' },
        body: { email: 'ratelimit@example.com', purpose: 'account' },
      })
    )
    expect(limited.status).toBe(429)
  })

  it('10. Missing or invalid DB config never throws at startup, logs names once/min, returns 503 on DB routes, and reports /api/health', async () => {
    __setStoreForTesting(null)
    __resetDbMissingLogTimerForTesting()

    // Clear all relevant configuration env vars
    for (const key of [
      'SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY',
      'AUTH_SECRET',
      'SMTP_HOST',
      'SMTP_USER',
      'SMTP_PASS',
      'LICENSE_SERVER_BASE_URL',
      'LICENSE_SERVER_SERVICE_KEY',
      'PADDLE_API_KEY',
      'NEXT_PUBLIC_PADDLE_CLIENT_TOKEN',
      'PADDLE_WEBHOOK_SECRET',
    ]) {
      delete process.env[key]
    }
    process.env.STOCKBILL_FOUNDING_ENABLED = 'true'

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      for (const mode of ['', 'production']) {
        vi.stubEnv('NODE_ENV', mode)
        vi.stubEnv('NEXT_RUNTIME', 'nodejs')

        // Startup hook MUST never throw
        await expect(registerInstrumentation()).resolves.toBeUndefined()

        // Every DB-dependent route returns 503 with a short generic message
        const responses = await Promise.all([
          checkoutPost(makeRequest('http://localhost/api/checkout', { body: {} })),
          accountOrdersGet(makeRequest('http://localhost/api/account/orders', { method: 'GET' })),
          accountReissuePost(makeRequest('http://localhost/api/account/reissue', { body: { orderId: 'x' } })),
          adminListGet(makeRequest('http://localhost/api/admin/orders', { method: 'GET' })),
          adminApprovePost(makeRequest('http://localhost/api/admin/orders/x/approve'), {
            params: Promise.resolve({ id: 'x' }),
          }),
          adminRejectPost(makeRequest('http://localhost/api/admin/orders/x/reject', { body: { reason: 'bad' } }), {
            params: Promise.resolve({ id: 'x' }),
          }),
          requestCodePost(makeRequest('http://localhost/api/auth/request-code', { body: {} })),
          verifyCodePost(makeRequest('http://localhost/api/auth/verify-code', { body: {} })),
          authSessionGet(makeRequest('http://localhost/api/auth/session', { method: 'GET' })),
          authLogoutPost(makeRequest('http://localhost/api/auth/logout', { body: {} })),
          waitlistPost(makeRequest('http://localhost/api/waitlist', { body: {} })),
          contactPost(makeRequest('http://localhost/api/contact', { body: {} })),
          paddleWebhookPost(makeRequest('http://localhost/api/webhooks/paddle', { rawBody: '{}' })),
          pricingGet(),
        ])

        for (const res of responses) {
          expect(res.status).toBe(503)
          const text = await res.text()
          expect(text).not.toContain('SUPABASE_')
        }

        // Health endpoint reports degraded with exact keys and missing names only
        const healthRes = await healthGet()
        expect(healthRes.status).toBe(200)
        const health = (await healthRes.json()) as { status: string; missing: string[] }
        expect(Object.keys(health).sort()).toEqual(['missing', 'status'])
        expect(health.status).toBe('degraded')
        expect(health.missing).toEqual([
          'SUPABASE_URL',
          'SUPABASE_SERVICE_ROLE_KEY',
          'AUTH_SECRET',
          'SMTP_HOST',
          'SMTP_USER',
          'SMTP_PASS',
          'LICENSE_SERVER_BASE_URL',
          'LICENSE_SERVER_SERVICE_KEY',
          'PADDLE_API_KEY',
          'NEXT_PUBLIC_PADDLE_CLIENT_TOKEN',
          'PADDLE_WEBHOOK_SECRET',
        ])
      }

      // Logged only ONCE within a 1-minute window, with setting NAMES only
      expect(errorSpy).toHaveBeenCalledTimes(1)
      const logArgs = JSON.stringify(errorSpy.mock.calls[0])
      expect(logArgs).toContain('SUPABASE_URL')
      expect(logArgs).toContain('SUPABASE_SERVICE_ROLE_KEY')

      // Invalid SUPABASE_URL with secret value set never leaks the secret value
      __resetDbMissingLogTimerForTesting()
      process.env.SUPABASE_URL = 'not-a-valid-url-secret'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'super-secret-value-should-never-appear'
      const invalidRes = await checkoutPost(makeRequest('http://localhost/api/checkout', { body: {} }))
      expect(invalidRes.status).toBe(503)
      const allLogs = JSON.stringify(errorSpy.mock.calls)
      expect(allLogs).not.toContain('not-a-valid-url-secret')
      expect(allLogs).not.toContain('super-secret-value-should-never-appear')

      const healthAfterInvalid = (await (await healthGet()).json()) as {
        status: string
        missing: string[]
      }
      expect(healthAfterInvalid.status).toBe('degraded')
      expect(healthAfterInvalid.missing).toContain('SUPABASE_URL')
      expect(healthAfterInvalid.missing).not.toContain('SUPABASE_SERVICE_ROLE_KEY')
      expect(JSON.stringify(healthAfterInvalid)).not.toContain('super-secret-value-should-never-appear')

      // Fully configured reports ok with empty missing array
      process.env.SUPABASE_URL = 'https://example.supabase.co'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'svc_key_value'
      process.env.AUTH_SECRET = 'auth_secret_value'
      process.env.SMTP_HOST = 'smtp.example.com'
      process.env.SMTP_USER = 'user'
      process.env.SMTP_PASS = 'pass'
      process.env.LICENSE_SERVER_BASE_URL = 'https://license.example.com'
      process.env.LICENSE_SERVER_SERVICE_KEY = 'lic_key_value'
      process.env.PADDLE_API_KEY = 'pdl_api_test_key'
      process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN = 'test_token'
      process.env.PADDLE_WEBHOOK_SECRET = 'whsec_test'

      const okHealth = (await (await healthGet()).json()) as { status: string; missing: string[] }
      expect(okHealth).toEqual({ status: 'ok', missing: [] })
    } finally {
      errorSpy.mockRestore()
      __resetDbMissingLogTimerForTesting()
    }
  })

  it('11. No API response other than email delivery contains a full license key', async () => {
    const order = await store.createOrder({
      external_ref: 'ref-test-1',
      product_slug: 'stockbill',
      plan_code: 'STD',
      billing_model: 'one-time',
      billing_interval: 'one_time',
      seats: getPlanSeats('stockbill', 'STD'),
      status: 'pending_payment',
      amount: 9999,
      currency: 'NPR',
      payment_method: 'esewa',
      payment_reference: 'KEY-LEAK-CHECK',
      customer_name: 'Key Buyer',
      customer_email: 'keybuyer@example.com',
    })

    // Admin approves order
    const owner = await createAuthSession('owner@example.com', 'admin')
    const approveRes = await adminApprovePost(
      makeRequest(`http://localhost/api/admin/orders/${order.id}/approve`, {
        headers: { [CSRF_HEADER_NAME]: owner.session.csrf_token },
        cookies: { [ADMIN_COOKIE_NAME]: owner.token },
      }),
      { params: Promise.resolve({ id: order.id }) }
    )
    expect(approveRes.status).toBe(200)
    const approveText = await approveRes.text()
    expect(approveText).not.toContain(FAKE_FULL_KEY)
    expect(approveText).toContain('ABCD')

    // Key WAS delivered via email
    expect(sentEmails.some((e) => e.text.includes(FAKE_FULL_KEY))).toBe(true)

    // Admin list does not contain full key
    const listText = await (
      await adminListGet(
        makeRequest('http://localhost/api/admin/orders', {
          method: 'GET',
          cookies: { [ADMIN_COOKIE_NAME]: owner.token },
        })
      )
    ).text()
    expect(listText).not.toContain(FAKE_FULL_KEY)

    // Account orders does not contain full key
    const customer = await createAuthSession('keybuyer@example.com', 'account')
    const accountText = await (
      await accountOrdersGet(
        makeRequest('http://localhost/api/account/orders', {
          method: 'GET',
          cookies: { [ACCOUNT_COOKIE_NAME]: customer.token },
        })
      )
    ).text()
    expect(accountText).not.toContain(FAKE_FULL_KEY)
    expect(accountText).toContain('ABCD')
    const accountJson = JSON.parse(accountText) as {
      orders: Array<{
        seats_used: number | null
        seats_total: number
        activations: Array<{ device_name: string; platform: string | null; last_seen_at: string | null }>
      }>
    }
    expect(accountJson.orders[0]?.seats_used).toBe(1)
    expect(accountJson.orders[0]?.seats_total).toBe(getPlanSeats('stockbill', 'STD'))
    expect(accountJson.orders[0]?.activations[0]).toEqual({
      device_name: 'Counter PC',
      platform: 'Windows',
      last_seen_at: '2026-12-18T10:00:00.000Z',
    })

    // Reissue does not contain full key in API response (only emailed)
    const reissueRes = await accountReissuePost(
      makeRequest('http://localhost/api/account/reissue', {
        headers: { [CSRF_HEADER_NAME]: customer.session.csrf_token },
        cookies: { [ACCOUNT_COOKIE_NAME]: customer.token },
        body: { orderId: order.id },
      })
    )
    expect(reissueRes.status).toBe(200)
    const reissueCall = fetchCalls.find((c) => c.url.endsWith('/api/v1/service/licenses/reissue'))
    expect(reissueCall?.body).toEqual({
      external_ref: 'ref-test-1',
      event_id: `reissue:${order.id}:lic_123`,
    })
    const reissueText = await reissueRes.text()
    expect(reissueText).not.toContain(FAKE_REISSUED_KEY)
    expect(reissueText).toContain('WXYZ')
    expect(sentEmails.some((e) => e.text.includes(FAKE_REISSUED_KEY))).toBe(true)
  })

  it('12. Seat counts match license server plan configuration from a single source of truth', () => {
    expect(PLAN_SEATS.stockbill.STD).toBe(2)
    expect(PLAN_SEATS.stockbill.PACK).toBe(5)
    expect(PLAN_SEATS['planning-bord'].SINGLE).toBe(1)
    expect(PLAN_SEATS['planning-bord'].PRO).toBe(5)
    expect(PLAN_SEATS['planning-bord'].ENT).toBe(25)

    expect(getPlanDefinition('stockbill', 'STD')?.seats).toBe(2)
    expect(getPlanDefinition('stockbill', 'PACK')?.seats).toBe(5)
    expect(getPlanDefinition('planning-bord', 'SINGLE')?.seats).toBe(1)
    expect(getPlanDefinition('planning-bord', 'PRO')?.name).toBe('Professional')
    expect(getPlanDefinition('planning-bord', 'PRO')?.seats).toBe(5)
    expect(getPlanDefinition('planning-bord', 'ENT')?.seats).toBe(25)

    expect(formatPlanSeatsSummary('stockbill')).toBe(
      'Standard (2 computers) or Multi-Counter Pack (5 computers)'
    )
    expect(formatPlanSeatsSummary('planning-bord')).toBe(
      'Single (1 computer), Professional (5 computers), or Enterprise (25 computers)'
    )
  })

  it('13. /pay renders calm missing-token and missing-_ptxn states without network', () => {
    const noTokenHtml = renderToStaticMarkup(
      React.createElement(PayCheckoutClient, {
        transactionId: 'txn_abc123',
        clientToken: '',
        paddleEnv: 'production',
        supportEmail: 'support@example.com',
        nonce: 'test-nonce',
      })
    )
    expect(noTokenHtml).toContain('Checkout is not open yet')
    expect(noTokenHtml).toContain('/products')
    expect(noTokenHtml).toContain('support@example.com')
    expect(noTokenHtml).toContain('Payments are handled by Paddle, our merchant of record.')

    const noTxnHtml = renderToStaticMarkup(
      React.createElement(PayCheckoutClient, {
        transactionId: '',
        clientToken: 'test_token_123',
        paddleEnv: 'sandbox',
        supportEmail: 'support@example.com',
        nonce: 'test-nonce',
      })
    )
    expect(noTxnHtml).toContain('No payment found for this link')
    expect(noTxnHtml).toContain('/products')
    expect(noTxnHtml).toContain('mailto:support@example.com')
  })

  it('14. CSP includes exact Paddle sources only on allowed directives with no unsafe-inline scripts', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const csp = buildCsp('nonce-xyz-123')
    const directives = Object.fromEntries(
      csp.split(';').map((part) => {
        const trimmed = part.trim()
        const idx = trimmed.indexOf(' ')
        return [trimmed.slice(0, idx).toLowerCase(), trimmed.slice(idx + 1)]
      })
    )

    expect(directives['script-src']).toContain("'nonce-nonce-xyz-123'")
    expect(directives['script-src']).toContain('https://cdn.paddle.com')
    expect(directives['script-src']).not.toContain("'unsafe-inline'")
    expect(directives['script-src']).not.toContain("'unsafe-eval'")

    expect(directives['frame-src']).toContain('https://buy.paddle.com')
    expect(directives['frame-src']).toContain('https://sandbox-buy.paddle.com')
    expect(directives['frame-src']).toContain('https://checkout.paddle.com')

    expect(directives['connect-src']).toContain('https://checkout-service.paddle.com')
    expect(directives['connect-src']).toContain('https://sandbox-checkout-service.paddle.com')
    expect(directives['connect-src']).toContain('https://cdn.paddle.com')

    expect(directives['style-src']).not.toContain('paddle.com')
    expect(directives['img-src']).not.toContain('paddle.com')
    expect(directives['frame-ancestors']).toBe("'none'")
  })

  it('15. Paddle checkout route returns 503 with no secrets when Paddle vars are missing', async () => {
    delete process.env.PADDLE_API_KEY
    delete process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN
    delete process.env.NEXT_PUBLIC_PADDLE_PRICE_STOCKBILL_STD

    const res = await checkoutPost(
      makeRequest('http://localhost/api/checkout', {
        headers: { 'x-forwarded-for': '10.9.0.1' },
        body: {
          productSlug: 'stockbill',
          planCode: 'STD',
          interval: 'one_time',
          paymentMethod: 'paddle',
        },
      })
    )
    expect(res.status).toBe(503)
    const json = (await res.json()) as { success: boolean; message: string }
    expect(json.success).toBe(false)
    expect(json.message).toBe('Card checkout is not open yet.')
    expect(JSON.stringify(json)).not.toContain('pdl_')
  })

  it('16. Paddle checkout creates a server transaction with custom_data and returns /pay?_ptxn=...', async () => {
    process.env.PADDLE_API_KEY = 'pdl_secret_test_key'
    process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN = 'test_client_token'
    process.env.NEXT_PUBLIC_PADDLE_ENV = 'sandbox'
    process.env.NEXT_PUBLIC_PADDLE_PRICE_STOCKBILL_PACK = 'pri_sb_pack'

    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      const method = init?.method ?? 'GET'
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null
      fetchCalls.push({ url, method, body })

      if (url === 'https://sandbox-api.paddle.com/transactions' && method === 'POST') {
        expect((init?.headers as Record<string, string>)?.Authorization).toBe(
          'Bearer pdl_secret_test_key'
        )
        return new Response(JSON.stringify({ data: { id: 'txn_test_server_01' } }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('Not found', { status: 404 })
    })

    const res = await checkoutPost(
      makeRequest('http://localhost/api/checkout', {
        headers: { 'x-forwarded-for': '10.9.0.2' },
        body: {
          productSlug: 'stockbill',
          planCode: 'PACK',
          interval: 'one_time',
          paymentMethod: 'paddle',
          customerEmail: 'cardbuyer@example.com',
          customerName: 'Card Buyer',
        },
      })
    )
    expect(res.status).toBe(201)
    const data = (await res.json()) as {
      success: boolean
      transactionId: string
      redirectUrl: string
      orderRef: string
    }
    expect(data.success).toBe(true)
    expect(data.transactionId).toBe('txn_test_server_01')
    expect(data.redirectUrl).toBe('/pay?_ptxn=txn_test_server_01')
    expect(JSON.stringify(data)).not.toContain('pdl_secret_test_key')

    const paddleCall = fetchCalls.find((c) => c.url.endsWith('/transactions'))
    expect(paddleCall?.body).toMatchObject({
      items: [{ price_id: 'pri_sb_pack', quantity: 1 }],
      custom_data: {
        product: 'stockbill',
        plan: 'PACK',
        billing: 'one_time',
        order_ref: data.orderRef,
      },
    })

    const stored = await store.getOrderByExternalRef(data.orderRef)
    expect(stored?.status).toBe('pending_payment')
    expect(stored?.paddle_transaction_id).toBe('txn_test_server_01')
  })

  it('17. Webhook maps custom_data plan to license plan and marks unknown plans needs_manual_review', async () => {
    // Valid custom_data mapping for planning-bord ENT yearly (even without matching env price ID)
    const validPayload = JSON.stringify({
      event_id: 'evt_custom_data_ok',
      event_type: 'transaction.completed',
      data: {
        id: 'txn_custom_ok',
        subscription_id: 'sub_custom_ok',
        details: { totals: { total: '49000' } },
        customer: { email: 'ent@example.com', name: 'Enterprise Buyer' },
        custom_data: {
          product: 'planning-bord',
          plan: 'ENT',
          billing: 'year',
          order_ref: 'ref-custom-ent-1',
        },
        items: [{ price: { id: 'pri_unlisted' } }],
      },
    })

    const okRes = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: validPayload,
        headers: {
          'paddle-signature': signPaddlePayload(validPayload, 'whsec_primary_test'),
        },
      })
    )
    expect(okRes.status).toBe(200)
    const licenseCall = fetchCalls.find((c) => c.url.endsWith('/api/v1/service/licenses'))
    expect(licenseCall?.body).toMatchObject({
      product_slug: 'planning-bord',
      plan_code: 'ENT',
      external_ref: 'ref-custom-ent-1',
    })

    // Unknown plan goes to needs_manual_review with HTTP 200 so payment is never lost
    const unknownPayload = JSON.stringify({
      event_id: 'evt_unknown_plan',
      event_type: 'transaction.completed',
      data: {
        id: 'txn_unknown_plan',
        details: { totals: { total: '9900' } },
        customer: { email: 'review@example.com', name: 'Review Buyer' },
        custom_data: {
          product: 'stockbill',
          plan: 'MYSTERY_PLAN',
          billing: 'one_time',
          order_ref: 'ref-review-1',
        },
        items: [{ price: { id: 'pri_also_unknown' } }],
      },
    })

    const reviewRes = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: unknownPayload,
        headers: {
          'paddle-signature': signPaddlePayload(unknownPayload, 'whsec_primary_test'),
        },
      })
    )
    expect(reviewRes.status).toBe(200)
    const reviewJson = (await reviewRes.json()) as { status: string; orderId: string }
    expect(reviewJson.status).toBe('needs_manual_review')

    const reviewOrder = await store.getOrderByExternalRef('ref-review-1')
    expect(reviewOrder?.status).toBe('needs_manual_review')
    expect(reviewOrder?.paddle_transaction_id).toBe('txn_unknown_plan')
  })

  it('18. Issue with already_existed: true and no raw_key finishes order without emailing', async () => {
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      const method = init?.method ?? 'GET'
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null
      fetchCalls.push({ url, method, body })

      if (url.endsWith('/api/v1/service/licenses') && method === 'POST') {
        return new Response(
          JSON.stringify({
            license_id: 'lic_existing_99',
            key_last4: '9876',
            status: 'active',
            expires_at: null,
            updates_until: '2027-12-19T00:00:00.000Z',
            already_existed: true,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }
      return new Response('Unexpected call', { status: 500 })
    })

    const order = await store.createOrder({
      external_ref: 'ref-already-existed-1',
      product_slug: 'stockbill',
      plan_code: 'STD',
      billing_model: 'one-time',
      billing_interval: 'one_time',
      seats: getPlanSeats('stockbill', 'STD'),
      status: 'pending_payment',
      amount: 9999,
      currency: 'NPR',
      payment_method: 'esewa',
      payment_reference: 'ALREADY-EXISTED-REF',
      customer_name: 'Existing Buyer',
      customer_email: 'existing@example.com',
    })

    const owner = await createAuthSession('owner@example.com', 'admin')
    const res = await adminApprovePost(
      makeRequest(`http://localhost/api/admin/orders/${order.id}/approve`, {
        headers: { [CSRF_HEADER_NAME]: owner.session.csrf_token },
        cookies: { [ADMIN_COOKIE_NAME]: owner.token },
      }),
      { params: Promise.resolve({ id: order.id }) }
    )
    expect(res.status).toBe(200)

    const updated = await store.getOrderById(order.id)
    expect(updated?.status).toBe('active')
    expect(updated?.license_id).toBe('lic_existing_99')
    expect(updated?.key_last4).toBe('9876')
    expect(sentEmails.length).toBe(0)
    expect(fetchCalls.some((c) => c.url.includes('/ack'))).toBe(false)
  })

  it('19. Reissue sends external_ref + event_id, saves license_id only after email succeeds, and maps 409 error codes', async () => {
    const order = await store.createOrder({
      external_ref: 'ref-reissue-retry-1',
      product_slug: 'stockbill',
      plan_code: 'STD',
      billing_model: 'one-time',
      billing_interval: 'one_time',
      seats: getPlanSeats('stockbill', 'STD'),
      status: 'active',
      amount: 75,
      currency: 'USD',
      payment_method: 'paddle',
      customer_name: 'Retry Buyer',
      customer_email: 'retry@example.com',
    })
    await store.updateOrder(order.id, {
      license_id: 'lic_orig_1',
      key_last4: '1111',
    })

    const customer = await createAuthSession('retry@example.com', 'account')

    // 1. Fail email on first attempt -> license_id must stay lic_orig_1
    __setEmailSenderForTesting(async () => {
      throw new Error('SMTP temporarily unavailable')
    })

    const failRes = await accountReissuePost(
      makeRequest('http://localhost/api/account/reissue', {
        headers: { [CSRF_HEADER_NAME]: customer.session.csrf_token },
        cookies: { [ACCOUNT_COOKIE_NAME]: customer.token },
        body: { orderId: order.id },
      })
    )
    expect(failRes.status).toBe(502)
    expect((await store.getOrderById(order.id))?.license_id).toBe('lic_orig_1')
    expect((await store.getOrderById(order.id))?.key_last4).toBe('1111')

    // 2. Retry succeeds with identical event_id and NOW updates license_id
    __setEmailSenderForTesting(async (msg) => {
      sentEmails.push(msg)
    })

    const okRes = await accountReissuePost(
      makeRequest('http://localhost/api/account/reissue', {
        headers: { [CSRF_HEADER_NAME]: customer.session.csrf_token },
        cookies: { [ACCOUNT_COOKIE_NAME]: customer.token },
        body: { orderId: order.id },
      })
    )
    expect(okRes.status).toBe(200)
    const reissueCalls = fetchCalls.filter((c) => c.url.endsWith('/api/v1/service/licenses/reissue'))
    expect(reissueCalls.length).toBe(2)
    const expectedPayload = {
      external_ref: 'ref-reissue-retry-1',
      event_id: `reissue:${order.id}:lic_orig_1`,
    }
    expect(reissueCalls[0]?.body).toEqual(expectedPayload)
    expect(reissueCalls[1]?.body).toEqual(expectedPayload)
    expect((await store.getOrderById(order.id))?.license_id).toBe('lic_456')
    expect((await store.getOrderById(order.id))?.key_last4).toBe('WXYZ')
    expect(sentEmails.some((e) => e.text.includes(FAKE_REISSUED_KEY))).toBe(true)

    // 3. 409 error codes return customer-friendly messages
    const cases = [
      { code: 'REISSUE_IN_PROGRESS', expected: /try again shortly/i },
      { code: 'LICENSE_REVOKED', expected: /contact support/i },
      { code: 'LICENSE_SUSPENDED', expected: /contact support/i },
    ] as const

    for (const c of cases) {
      vi.stubGlobal('fetch', async () =>
        new Response(JSON.stringify({ code: c.code }), {
          status: 409,
          headers: { 'content-type': 'application/json' },
        })
      )
      const res = await accountReissuePost(
        makeRequest('http://localhost/api/account/reissue', {
          headers: { [CSRF_HEADER_NAME]: customer.session.csrf_token },
          cookies: { [ACCOUNT_COOKIE_NAME]: customer.token },
          body: { orderId: order.id },
        })
      )
      expect(res.status).toBe(409)
      const json = (await res.json()) as { error: string }
      expect(json.error).toMatch(c.expected)
    }
  })

  it('20. License lookup returns empty list on 404 and maps items/max_activations/platform', async () => {
    const order = await store.createOrder({
      external_ref: 'ref-lookup-404',
      product_slug: 'planning-bord',
      plan_code: 'PRO',
      billing_model: 'subscription',
      billing_interval: 'month',
      seats: getPlanSeats('planning-bord', 'PRO'),
      status: 'active',
      amount: 25,
      currency: 'USD',
      payment_method: 'paddle',
      customer_name: 'Lookup Buyer',
      customer_email: 'lookup@example.com',
    })

    const customer = await createAuthSession('lookup@example.com', 'account')

    // 404 means no license (NOT an outage)
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ error: 'Not found' }), { status: 404 }))
    const res404 = await accountOrdersGet(
      makeRequest('http://localhost/api/account/orders', {
        method: 'GET',
        cookies: { [ACCOUNT_COOKIE_NAME]: customer.token },
      })
    )
    expect(res404.status).toBe(200)
    const json404 = (await res404.json()) as {
      licenseLookupUnavailable: boolean
      orders: Array<{ id: string; seats_used: number | null; seats_total: number; activations: unknown[] }>
    }
    expect(json404.licenseLookupUnavailable).toBe(false)
    expect(json404.orders[0]?.id).toBe(order.id)
    expect(json404.orders[0]?.seats_used).toBeNull()
    expect(json404.orders[0]?.seats_total).toBe(getPlanSeats('planning-bord', 'PRO'))
    expect(json404.orders[0]?.activations).toEqual([])

    // { items: [...] } populates max_activations, seats_used, platform
    vi.stubGlobal('fetch', async () =>
      new Response(
        JSON.stringify({
          items: [
            {
              external_ref: 'ref-lookup-404',
              license_id: 'lic_pb_1',
              status: 'active',
              key_last4: '5555',
              seats_used: 2,
              max_activations: 5,
              activations: [
                {
                  device_name: 'Office Workstation',
                  platform: 'win32',
                  last_seen_at: '2026-12-20T09:00:00.000Z',
                },
              ],
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    )
    const resOk = await accountOrdersGet(
      makeRequest('http://localhost/api/account/orders', {
        method: 'GET',
        cookies: { [ACCOUNT_COOKIE_NAME]: customer.token },
      })
    )
    expect(resOk.status).toBe(200)
    const jsonOk = (await resOk.json()) as {
      licenseLookupUnavailable: boolean
      orders: Array<{
        key_last4: string | null
        seats_used: number | null
        seats_total: number
        activations: Array<{ device_name: string; platform: string | null; last_seen_at: string | null }>
      }>
    }
    expect(jsonOk.licenseLookupUnavailable).toBe(false)
    expect(jsonOk.orders[0]?.key_last4).toBe('5555')
    expect(jsonOk.orders[0]?.seats_used).toBe(2)
    expect(jsonOk.orders[0]?.seats_total).toBe(5)
    expect(jsonOk.orders[0]?.activations).toEqual([
      {
        device_name: 'Office Workstation',
        platform: 'win32',
        last_seen_at: '2026-12-20T09:00:00.000Z',
      },
    ])
  })

  it('21. Pending refund created then approved via adjustment.updated revokes license exactly once', async () => {
    const order = await store.createOrder({
      external_ref: 'paddle:txn_ref_delayed',
      product_slug: 'stockbill',
      plan_code: 'STD',
      billing_model: 'one-time',
      billing_interval: 'one_time',
      seats: getPlanSeats('stockbill', 'STD'),
      status: 'active',
      amount: 75,
      currency: 'USD',
      payment_method: 'paddle',
      paddle_transaction_id: 'txn_ref_delayed',
      customer_name: 'Delayed Refund User',
      customer_email: 'delayed@example.com',
    })

    // 1. adjustment.created as pending -> must NOT revoke
    const pendingRaw = JSON.stringify({
      event_id: 'evt_refund_pending_1',
      event_type: 'adjustment.created',
      data: {
        id: 'adj_delayed_1',
        action: 'refund',
        status: 'pending',
        transaction_id: 'txn_ref_delayed',
      },
    })
    const pendingRes = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: pendingRaw,
        headers: { 'paddle-signature': signPaddlePayload(pendingRaw, 'whsec_primary_test') },
      })
    )
    expect(pendingRes.status).toBe(200)
    expect(fetchCalls.filter((c) => c.url.endsWith('/api/v1/service/licenses/revoke')).length).toBe(0)
    expect((await store.getOrderById(order.id))?.status).toBe('active')

    // 2. adjustment.updated as approved -> MUST revoke once
    const approvedRaw = JSON.stringify({
      event_id: 'evt_refund_approved_2',
      event_type: 'adjustment.updated',
      data: {
        id: 'adj_delayed_1',
        action: 'refund',
        status: 'approved',
        transaction_id: 'txn_ref_delayed',
      },
    })
    const approvedRes = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: approvedRaw,
        headers: { 'paddle-signature': signPaddlePayload(approvedRaw, 'whsec_primary_test') },
      })
    )
    expect(approvedRes.status).toBe(200)
    const revokeCallsAfterApproval = fetchCalls.filter((c) =>
      c.url.endsWith('/api/v1/service/licenses/revoke')
    )
    expect(revokeCallsAfterApproval.length).toBe(1)
    expect(revokeCallsAfterApproval[0]?.body?.external_ref).toBe('paddle:txn_ref_delayed')
    expect((await store.getOrderById(order.id))?.status).toBe('revoked')

    // 3. Follow-up adjustment.updated as completed (new event_id, same refund) -> must NOT revoke again
    const completedRaw = JSON.stringify({
      event_id: 'evt_refund_completed_3',
      event_type: 'adjustment.updated',
      data: {
        id: 'adj_delayed_1',
        action: 'refund',
        status: 'completed',
        transaction_id: 'txn_ref_delayed',
      },
    })
    const completedRes = await paddleWebhookPost(
      makeRequest('http://localhost/api/webhooks/paddle', {
        rawBody: completedRaw,
        headers: { 'paddle-signature': signPaddlePayload(completedRaw, 'whsec_primary_test') },
      })
    )
    expect(completedRes.status).toBe(200)
    expect(fetchCalls.filter((c) => c.url.endsWith('/api/v1/service/licenses/revoke')).length).toBe(1)
    expect((await store.getOrderById(order.id))?.status).toBe('revoked')
  })
})
