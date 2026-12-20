// ─────────────────────────────────────────────
// Modullex — Database Layer (Supabase Service Role + Test Store Injection)
// • Missing or invalid database settings never crash server startup or marketing pages.
// • Database-dependent routes return HTTP 503 and log missing setting NAMES once per minute.
// • In-memory store is ONLY used when explicitly injected by tests via __setStoreForTesting.
// • Zero seeded demo orders or fake license keys anywhere.
// • Never stores plaintext license keys.
// ─────────────────────────────────────────────

import crypto from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  getMissingDatabaseEnvVars,
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
} from './config'
import type { BillingInterval, BillingModel, PlanCode, ProductSlug } from './pricing'
import { logError, normalizePaymentReference } from './security'
import type { CurrencyCode, OrderRecord, OrderStatus, PaymentMethod } from './types'

export interface CreateOrderInput {
  external_ref?: string
  product_slug: ProductSlug
  plan_code: PlanCode
  billing_model: BillingModel
  billing_interval: BillingInterval
  seats: number
  status?: OrderStatus
  amount: number
  currency: CurrencyCode
  payment_method: PaymentMethod
  payment_reference?: string | null
  customer_name: string
  customer_email: string
  business_name?: string | null
  phone?: string | null
  paddle_transaction_id?: string | null
  paddle_subscription_id?: string | null
  paddle_customer_id?: string | null
  paddle_price_id?: string | null
  is_founding?: boolean
}

export interface UpdateOrderPatch {
  status?: OrderStatus
  license_id?: string | null
  key_last4?: string | null
  expires_at?: string | null
  updates_until?: string | null
  paddle_transaction_id?: string | null
  paddle_subscription_id?: string | null
  paddle_customer_id?: string | null
  paddle_price_id?: string | null
  rejection_reason?: string | null
  fulfilment_error?: string | null
  approved_at?: string | null
  approved_by?: string | null
}

export interface OtpChallengeRecord {
  id: string
  email: string
  purpose: 'account' | 'admin'
  code_hash: string
  attempts: number
  max_attempts: number
  expires_at: string
  consumed_at: string | null
  created_at: string
}

export interface SessionRecord {
  id: string
  token_hash: string
  email: string
  scope: 'account' | 'admin'
  csrf_token: string
  expires_at: string
  created_at: string
}

export class DuplicatePaymentReferenceError extends Error {
  constructor() {
    super('This payment reference has already been submitted.')
    this.name = 'DuplicatePaymentReferenceError'
  }
}

export class DuplicateWebhookEventError extends Error {
  constructor() {
    super('Webhook event already processed.')
    this.name = 'DuplicateWebhookEventError'
  }
}

export interface StoreAdapter {
  checkRateLimit(key: string, max: number, windowSeconds: number): Promise<boolean>
  createOrder(input: CreateOrderInput): Promise<OrderRecord>
  getOrderById(id: string): Promise<OrderRecord | null>
  getOrderByExternalRef(externalRef: string): Promise<OrderRecord | null>
  getOrderByPaddleTransactionId(txId: string): Promise<OrderRecord | null>
  getOrderByPaddleSubscriptionId(subId: string): Promise<OrderRecord | null>
  listOrders(status?: OrderStatus): Promise<OrderRecord[]>
  listOrdersByEmail(email: string): Promise<OrderRecord[]>
  updateOrder(id: string, patch: UpdateOrderPatch): Promise<OrderRecord | null>
  countFoundingStockbillOrders(): Promise<number>
  claimWebhookEvent(eventId: string, provider: string, eventType: string): Promise<boolean>
  releaseWebhookEvent(eventId: string): Promise<void>
  markWebhookEventDone(eventId: string): Promise<void>
  createOtpChallenge(input: {
    email: string
    purpose: 'account' | 'admin'
    code_hash: string
    expires_at: string
    max_attempts: number
  }): Promise<OtpChallengeRecord>
  getLatestOtpChallenge(email: string, purpose: 'account' | 'admin'): Promise<OtpChallengeRecord | null>
  incrementOtpAttempts(id: string): Promise<number>
  consumeOtpChallenge(id: string): Promise<boolean>
  createSession(input: {
    token_hash: string
    email: string
    scope: 'account' | 'admin'
    csrf_token: string
    expires_at: string
  }): Promise<SessionRecord>
  getSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null>
  deleteSessionByTokenHash(tokenHash: string): Promise<void>
  saveContactSubmission(input: {
    name: string
    email: string | null
    phone: string | null
    business_name: string | null
    product: string | null
    topic: string
    message: string
  }): Promise<void>
  saveWaitlistEntry(email: string, productCode: string | null): Promise<boolean>
}

// ── In-Memory Store (DEVELOPMENT & TESTS ONLY — zero seeded data) ───────────
export function createInMemoryStore(): StoreAdapter {
  const orders = new Map<string, OrderRecord>()
  const webhookEvents = new Map<string, { status: string }>()
  const otpChallenges: OtpChallengeRecord[] = []
  const sessions = new Map<string, SessionRecord>()
  const rateLimits = new Map<string, { count: number; windowStart: number }>()
  const waitlist = new Set<string>()
  const contacts: Array<Record<string, unknown>> = []

  return {
    async checkRateLimit(key, max, windowSeconds) {
      const now = Date.now()
      const windowMs = windowSeconds * 1000
      const existing = rateLimits.get(key)
      if (!existing || now - existing.windowStart >= windowMs) {
        rateLimits.set(key, { count: 1, windowStart: now })
        return true
      }
      if (existing.count >= max) return false
      existing.count += 1
      return true
    },

    async createOrder(input) {
      if (input.payment_reference) {
        const norm = normalizePaymentReference(input.payment_reference)
        for (const existing of orders.values()) {
          if (
            existing.payment_method === input.payment_method &&
            existing.payment_reference &&
            normalizePaymentReference(existing.payment_reference) === norm
          ) {
            throw new DuplicatePaymentReferenceError()
          }
        }
      }
      if (input.paddle_transaction_id) {
        for (const existing of orders.values()) {
          if (existing.paddle_transaction_id === input.paddle_transaction_id) {
            return existing
          }
        }
      }

      const id = crypto.randomUUID()
      const externalRef = input.external_ref?.trim() || id
      for (const existing of orders.values()) {
        if (existing.external_ref === externalRef) {
          return existing
        }
      }

      const now = new Date().toISOString()
      const record: OrderRecord = {
        id,
        external_ref: externalRef,
        product_slug: input.product_slug,
        plan_code: input.plan_code,
        billing_model: input.billing_model,
        billing_interval: input.billing_interval,
        seats: input.seats,
        status: input.status ?? 'pending_payment',
        amount: input.amount,
        currency: input.currency,
        payment_method: input.payment_method,
        payment_reference: input.payment_reference ?? null,
        customer_name: input.customer_name,
        customer_email: input.customer_email.toLowerCase(),
        business_name: input.business_name ?? null,
        phone: input.phone ?? null,
        license_id: null,
        key_last4: null,
        expires_at: null,
        updates_until: null,
        paddle_transaction_id: input.paddle_transaction_id ?? null,
        paddle_subscription_id: input.paddle_subscription_id ?? null,
        paddle_customer_id: input.paddle_customer_id ?? null,
        paddle_price_id: input.paddle_price_id ?? null,
        rejection_reason: null,
        fulfilment_error: null,
        is_founding: Boolean(input.is_founding),
        created_at: now,
        updated_at: now,
        approved_at: null,
        approved_by: null,
      }
      orders.set(id, record)
      return { ...record }
    },

    async getOrderById(id) {
      const found = orders.get(id)
      return found ? { ...found } : null
    },

    async getOrderByExternalRef(externalRef) {
      for (const o of orders.values()) {
        if (o.external_ref === externalRef) return { ...o }
      }
      return null
    },

    async getOrderByPaddleTransactionId(txId) {
      for (const o of orders.values()) {
        if (o.paddle_transaction_id === txId) return { ...o }
      }
      return null
    },

    async getOrderByPaddleSubscriptionId(subId) {
      const matches = Array.from(orders.values())
        .filter((o) => o.paddle_subscription_id === subId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
      return matches[0] ? { ...matches[0] } : null
    },

    async listOrders(status) {
      return Array.from(orders.values())
        .filter((o) => (status ? o.status === status : true))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((o) => ({ ...o }))
    },

    async listOrdersByEmail(email) {
      const normalized = email.trim().toLowerCase()
      return Array.from(orders.values())
        .filter((o) => o.customer_email.toLowerCase() === normalized)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((o) => ({ ...o }))
    },

    async updateOrder(id, patch) {
      const existing = orders.get(id)
      if (!existing) return null
      const updated: OrderRecord = {
        ...existing,
        ...patch,
        updated_at: new Date().toISOString(),
      }
      orders.set(id, updated)
      return { ...updated }
    },

    async countFoundingStockbillOrders() {
      let count = 0
      for (const o of orders.values()) {
        if (
          o.product_slug === 'stockbill' &&
          o.is_founding &&
          (o.status === 'active' || o.status === 'pending_payment' || o.status === 'fulfilment_failed')
        ) {
          count += 1
        }
      }
      return count
    },

    async claimWebhookEvent(eventId) {
      if (webhookEvents.has(eventId)) return false
      webhookEvents.set(eventId, { status: 'processing' })
      return true
    },

    async releaseWebhookEvent(eventId) {
      webhookEvents.delete(eventId)
    },

    async markWebhookEventDone(eventId) {
      webhookEvents.set(eventId, { status: 'done' })
    },

    async createOtpChallenge(input) {
      const record: OtpChallengeRecord = {
        id: crypto.randomUUID(),
        email: input.email.toLowerCase(),
        purpose: input.purpose,
        code_hash: input.code_hash,
        attempts: 0,
        max_attempts: input.max_attempts,
        expires_at: input.expires_at,
        consumed_at: null,
        created_at: new Date().toISOString(),
      }
      otpChallenges.push(record)
      return { ...record }
    },

    async getLatestOtpChallenge(email, purpose) {
      const norm = email.trim().toLowerCase()
      const matches = otpChallenges
        .filter((c) => c.email === norm && c.purpose === purpose && !c.consumed_at)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
      return matches[0] ? { ...matches[0] } : null
    },

    async incrementOtpAttempts(id) {
      const found = otpChallenges.find((c) => c.id === id)
      if (!found) return 999
      found.attempts += 1
      return found.attempts
    },

    async consumeOtpChallenge(id) {
      const found = otpChallenges.find((c) => c.id === id)
      if (!found || found.consumed_at) return false
      found.consumed_at = new Date().toISOString()
      return true
    },

    async createSession(input) {
      const record: SessionRecord = {
        id: crypto.randomUUID(),
        token_hash: input.token_hash,
        email: input.email.toLowerCase(),
        scope: input.scope,
        csrf_token: input.csrf_token,
        expires_at: input.expires_at,
        created_at: new Date().toISOString(),
      }
      sessions.set(input.token_hash, record)
      return { ...record }
    },

    async getSessionByTokenHash(tokenHash) {
      const found = sessions.get(tokenHash)
      if (!found) return null
      if (new Date(found.expires_at).getTime() <= Date.now()) {
        sessions.delete(tokenHash)
        return null
      }
      return { ...found }
    },

    async deleteSessionByTokenHash(tokenHash) {
      sessions.delete(tokenHash)
    },

    async saveContactSubmission(input) {
      contacts.push({ ...input, id: crypto.randomUUID(), created_at: new Date().toISOString() })
    },

    async saveWaitlistEntry(email, _productCode) {
      const norm = email.trim().toLowerCase()
      if (waitlist.has(norm)) return false
      waitlist.add(norm)
      return true
    },
  }
}

// ── Supabase Service-Role Store ─────────────────────────────────────────────
function createSupabaseStore(client: SupabaseClient): StoreAdapter {
  const mapOrder = (row: Record<string, unknown>): OrderRecord => ({
    id: String(row.id),
    external_ref: String(row.external_ref),
    product_slug: String(row.product_slug) as ProductSlug,
    plan_code: String(row.plan_code) as PlanCode,
    billing_model: String(row.billing_model) as BillingModel,
    billing_interval: String(row.billing_interval) as BillingInterval,
    seats: Number(row.seats ?? 1),
    status: String(row.status) as OrderStatus,
    amount: Number(row.amount ?? 0),
    currency: String(row.currency) as CurrencyCode,
    payment_method: String(row.payment_method) as PaymentMethod,
    payment_reference: row.payment_reference ? String(row.payment_reference) : null,
    customer_name: String(row.customer_name ?? ''),
    customer_email: String(row.customer_email ?? ''),
    business_name: row.business_name ? String(row.business_name) : null,
    phone: row.phone ? String(row.phone) : null,
    license_id: row.license_id ? String(row.license_id) : null,
    key_last4: row.key_last4 ? String(row.key_last4) : null,
    expires_at: row.expires_at ? String(row.expires_at) : null,
    updates_until: row.updates_until ? String(row.updates_until) : null,
    paddle_transaction_id: row.paddle_transaction_id ? String(row.paddle_transaction_id) : null,
    paddle_subscription_id: row.paddle_subscription_id ? String(row.paddle_subscription_id) : null,
    paddle_customer_id: row.paddle_customer_id ? String(row.paddle_customer_id) : null,
    paddle_price_id: row.paddle_price_id ? String(row.paddle_price_id) : null,
    rejection_reason: row.rejection_reason ? String(row.rejection_reason) : null,
    fulfilment_error: row.fulfilment_error ? String(row.fulfilment_error) : null,
    is_founding: Boolean(row.is_founding),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    approved_at: row.approved_at ? String(row.approved_at) : null,
    approved_by: row.approved_by ? String(row.approved_by) : null,
  })

  return {
    async checkRateLimit(key, max, windowSeconds) {
      const { data, error } = await client.rpc('check_rate_limit', {
        p_key: key,
        p_max: max,
        p_window_seconds: windowSeconds,
      })
      if (error) {
        throw new Error('Rate limit check failed.')
      }
      return Boolean(data)
    },

    async createOrder(input) {
      const id = crypto.randomUUID()
      const externalRef = input.external_ref?.trim() || id
      const { data, error } = await client
        .from('orders')
        .insert({
          id,
          external_ref: externalRef,
          product_slug: input.product_slug,
          plan_code: input.plan_code,
          billing_model: input.billing_model,
          billing_interval: input.billing_interval,
          seats: input.seats,
          status: input.status ?? 'pending_payment',
          amount: input.amount,
          currency: input.currency,
          payment_method: input.payment_method,
          payment_reference: input.payment_reference ? input.payment_reference.trim() : null,
          customer_name: input.customer_name,
          customer_email: input.customer_email.toLowerCase(),
          business_name: input.business_name ?? null,
          phone: input.phone ?? null,
          paddle_transaction_id: input.paddle_transaction_id ?? null,
          paddle_subscription_id: input.paddle_subscription_id ?? null,
          paddle_customer_id: input.paddle_customer_id ?? null,
          paddle_price_id: input.paddle_price_id ?? null,
          is_founding: Boolean(input.is_founding),
        })
        .select('*')
        .single()

      if (error) {
        if (error.code === '23505') {
          if (error.message.includes('payment_reference')) {
            throw new DuplicatePaymentReferenceError()
          }
          const existing = await this.getOrderByExternalRef(externalRef)
          if (existing) return existing
          if (input.paddle_transaction_id) {
            const byTx = await this.getOrderByPaddleTransactionId(input.paddle_transaction_id)
            if (byTx) return byTx
          }
        }
        throw new Error(`Order creation failed: ${error.code ?? 'db_error'}`)
      }

      return mapOrder(data as Record<string, unknown>)
    },

    async getOrderById(id) {
      const { data, error } = await client.from('orders').select('*').eq('id', id).maybeSingle()
      if (error || !data) return null
      return mapOrder(data as Record<string, unknown>)
    },

    async getOrderByExternalRef(externalRef) {
      const { data, error } = await client
        .from('orders')
        .select('*')
        .eq('external_ref', externalRef)
        .maybeSingle()
      if (error || !data) return null
      return mapOrder(data as Record<string, unknown>)
    },

    async getOrderByPaddleTransactionId(txId) {
      const { data, error } = await client
        .from('orders')
        .select('*')
        .eq('paddle_transaction_id', txId)
        .maybeSingle()
      if (error || !data) return null
      return mapOrder(data as Record<string, unknown>)
    },

    async getOrderByPaddleSubscriptionId(subId) {
      const { data, error } = await client
        .from('orders')
        .select('*')
        .eq('paddle_subscription_id', subId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error || !data) return null
      return mapOrder(data as Record<string, unknown>)
    },

    async listOrders(status) {
      let query = client.from('orders').select('*').order('created_at', { ascending: false }).limit(200)
      if (status) query = query.eq('status', status)
      const { data, error } = await query
      if (error || !data) return []
      return data.map((row) => mapOrder(row as Record<string, unknown>))
    },

    async listOrdersByEmail(email) {
      const normalized = email.trim().toLowerCase()
      const { data, error } = await client
        .from('orders')
        .select('*')
        .ilike('customer_email', normalized)
        .order('created_at', { ascending: false })
        .limit(100)
      if (error || !data) return []
      return data.map((row) => mapOrder(row as Record<string, unknown>))
    },

    async updateOrder(id, patch) {
      const { data, error } = await client
        .from('orders')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .maybeSingle()
      if (error || !data) return null
      return mapOrder(data as Record<string, unknown>)
    },

    async countFoundingStockbillOrders() {
      const { count, error } = await client
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('product_slug', 'stockbill')
        .eq('is_founding', true)
        .in('status', ['active', 'pending_payment', 'fulfilment_failed'])
      if (error) return 0
      return count ?? 0
    },

    async claimWebhookEvent(eventId, provider, eventType) {
      const { error } = await client
        .from('webhook_events')
        .insert({ event_id: eventId, provider, event_type: eventType, status: 'processing' })
      if (error) {
        if (error.code === '23505') return false
        throw new Error(`Webhook event claim failed: ${error.code ?? 'db_error'}`)
      }
      return true
    },

    async releaseWebhookEvent(eventId) {
      await client.from('webhook_events').delete().eq('event_id', eventId)
    },

    async markWebhookEventDone(eventId) {
      await client.from('webhook_events').update({ status: 'done' }).eq('event_id', eventId)
    },

    async createOtpChallenge(input) {
      const { data, error } = await client
        .from('otp_challenges')
        .insert({
          email: input.email.toLowerCase(),
          purpose: input.purpose,
          code_hash: input.code_hash,
          max_attempts: input.max_attempts,
          expires_at: input.expires_at,
        })
        .select('*')
        .single()
      if (error || !data) throw new Error('Failed to create verification challenge.')
      return data as OtpChallengeRecord
    },

    async getLatestOtpChallenge(email, purpose) {
      const { data, error } = await client
        .from('otp_challenges')
        .select('*')
        .eq('email', email.trim().toLowerCase())
        .eq('purpose', purpose)
        .is('consumed_at', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error || !data) return null
      return data as OtpChallengeRecord
    },

    async incrementOtpAttempts(id) {
      const { data: current } = await client
        .from('otp_challenges')
        .select('attempts')
        .eq('id', id)
        .maybeSingle()
      const next = Number(current?.attempts ?? 0) + 1
      await client.from('otp_challenges').update({ attempts: next }).eq('id', id)
      return next
    },

    async consumeOtpChallenge(id) {
      const { data, error } = await client
        .from('otp_challenges')
        .update({ consumed_at: new Date().toISOString() })
        .eq('id', id)
        .is('consumed_at', null)
        .select('id')
        .maybeSingle()
      if (error || !data) return false
      return true
    },

    async createSession(input) {
      const { data, error } = await client
        .from('sessions')
        .insert({
          token_hash: input.token_hash,
          email: input.email.toLowerCase(),
          scope: input.scope,
          csrf_token: input.csrf_token,
          expires_at: input.expires_at,
        })
        .select('*')
        .single()
      if (error || !data) throw new Error('Failed to create session.')
      return data as SessionRecord
    },

    async getSessionByTokenHash(tokenHash) {
      const { data, error } = await client
        .from('sessions')
        .select('*')
        .eq('token_hash', tokenHash)
        .maybeSingle()
      if (error || !data) return null
      if (new Date(String(data.expires_at)).getTime() <= Date.now()) {
        await client.from('sessions').delete().eq('token_hash', tokenHash)
        return null
      }
      return data as SessionRecord
    },

    async deleteSessionByTokenHash(tokenHash) {
      await client.from('sessions').delete().eq('token_hash', tokenHash)
    },

    async saveContactSubmission(input) {
      await client.from('contact_submissions').insert(input)
    },

    async saveWaitlistEntry(email, productCode) {
      const { error } = await client
        .from('waitlist_entries')
        .insert({ email: email.trim().toLowerCase(), product_code: productCode })
      if (error) {
        if (error.code === '23505') return false
        throw new Error('Failed to save waitlist entry.')
      }
      return true
    },
  }
}

export class DatabaseNotConfiguredError extends Error {
  public readonly missing: string[]

  constructor(missing: string[]) {
    super('Database is not configured.')
    this.name = 'DatabaseNotConfiguredError'
    this.missing = missing
  }
}

const DB_MISSING_LOG_INTERVAL_MS = 60_000
let lastMissingDbLogAt = 0

export function __resetDbMissingLogTimerForTesting(): void {
  lastMissingDbLogAt = 0
}

/**
 * Logs only the NAMES (never values) of missing/invalid database settings at most once per minute.
 */
export function logMissingDatabaseConfigOnce(missing: string[]): void {
  const now = Date.now()
  if (lastMissingDbLogAt !== 0 && now - lastMissingDbLogAt < DB_MISSING_LOG_INTERVAL_MS) {
    return
  }
  lastMissingDbLogAt = now
  logError('database.not_configured', { missing: missing.join(', ') })
}

let cachedStore: StoreAdapter | null = null
let cachedStoreKey: string | null = null
let injectedStoreForTests: StoreAdapter | null = null

export function __setStoreForTesting(store: StoreAdapter | null): void {
  injectedStoreForTests = store
}

export function getDatabaseConfigurationError(): string[] {
  if (injectedStoreForTests) return []
  return getMissingDatabaseEnvVars()
}

export function isDatabaseAvailable(): boolean {
  return getDatabaseConfigurationError().length === 0
}

export function getStore(): StoreAdapter {
  if (injectedStoreForTests) return injectedStoreForTests

  const missing = getMissingDatabaseEnvVars()
  if (missing.length > 0) {
    logMissingDatabaseConfigOnce(missing)
    throw new DatabaseNotConfiguredError(missing)
  }

  const url = getSupabaseUrl()
  const key = getSupabaseServiceRoleKey()
  const fingerprint = `${url}\0${key}`

  if (!cachedStore || cachedStoreKey !== fingerprint) {
    try {
      const client = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      cachedStore = createSupabaseStore(client)
      cachedStoreKey = fingerprint
    } catch {
      logMissingDatabaseConfigOnce(['SUPABASE_URL'])
      throw new DatabaseNotConfiguredError(['SUPABASE_URL'])
    }
  }

  return cachedStore
}
