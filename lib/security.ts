// ─────────────────────────────────────────────
// Modullex — Security Helpers
// • Never logs emails, license keys, tokens, or payment references
// • Respects TRUST_PROXY_HEADERS before reading forwarding headers
// • Constant-time multi-signature Paddle HMAC verification + 5-min skew check
// • Input validation schemas via Zod
// ─────────────────────────────────────────────

import crypto from 'node:crypto'
import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { shouldTrustProxyHeaders } from './config'

const SENSITIVE_KEY_PATTERN =
  /(email|key|token|secret|password|authorization|cookie|reference|ref|phone|code|otp|signature)/i

/**
 * Redacts PII, license keys, tokens, payment references, and auth headers before logging.
 */
export function redactMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined
  const safe: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(meta)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      safe[k] = '[redacted]'
    } else if (typeof v === 'string') {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
      safe[k] = isUuid
        ? v
        : v
            .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
            .replace(/\b(?:[A-Z0-9]{4,}-){3,}[A-Z0-9]{4,}\b/gi, '[redacted-key]')
            .slice(0, 200)
    } else if (typeof v === 'number' || typeof v === 'boolean' || v === null) {
      safe[k] = v
    } else {
      safe[k] = '[object]'
    }
  }
  return safe
}

export function logInfo(event: string, meta?: Record<string, unknown>): void {
  const safe = redactMeta(meta)
  if (safe) {
    console.info(`[modullex] ${event}`, safe)
  } else {
    console.info(`[modullex] ${event}`)
  }
}

export function logWarn(event: string, meta?: Record<string, unknown>): void {
  const safe = redactMeta(meta)
  if (safe) {
    console.warn(`[modullex] ${event}`, safe)
  } else {
    console.warn(`[modullex] ${event}`)
  }
}

export function logError(event: string, meta?: Record<string, unknown>): void {
  const safe = redactMeta(meta)
  if (safe) {
    console.error(`[modullex] ${event}`, safe)
  } else {
    console.error(`[modullex] ${event}`)
  }
}

/**
 * Returns client IP only trusting proxy headers when TRUST_PROXY_HEADERS === 'true'.
 */
export function getClientIp(req: NextRequest): string {
  if (shouldTrustProxyHeaders()) {
    const xff = req.headers.get('x-forwarded-for')
    if (xff) {
      const first = xff.split(',')[0]?.trim()
      if (first && first.length <= 64) return first
    }
    const realIp = req.headers.get('x-real-ip')?.trim()
    if (realIp && realIp.length <= 64) return realIp
  }
  // Fallback when proxy headers are not trusted (local/direct socket)
  const reqWithIp = req as NextRequest & { ip?: string }
  return reqWithIp.ip && reqWithIp.ip.length <= 64 ? reqWithIp.ip : 'untrusted-client'
}

export function safeEqualHex(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'utf8')
    const bufB = Buffer.from(b, 'utf8')
    if (bufA.length !== bufB.length) return false
    return crypto.timingSafeEqual(bufA, bufB)
  } catch {
    return false
  }
}

export function safeEqualToken(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length === 0 || bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export interface PaddleSignatureVerificationResult {
  valid: boolean
  reason?: 'missing_header' | 'missing_secret' | 'malformed_header' | 'timestamp_skew' | 'mismatch'
}

/**
 * Verifies Paddle `Paddle-Signature` header (`ts=...;h1=...;h1=...`).
 * - Supports multiple `h1=` signatures and multiple comma-separated webhook secrets for rotation.
 * - Uses constant-time comparison.
 * - Rejects timestamps older or further in the future than maxSkewSeconds (default 300s = 5 min).
 */
export function verifyPaddleSignature(params: {
  rawBody: string
  signatureHeader: string | null
  secrets: string[]
  nowMs?: number
  maxSkewSeconds?: number
}): PaddleSignatureVerificationResult {
  const { rawBody, signatureHeader, secrets, nowMs = Date.now(), maxSkewSeconds = 300 } = params

  if (!signatureHeader || !signatureHeader.trim()) {
    return { valid: false, reason: 'missing_header' }
  }
  const activeSecrets = secrets.map((s) => s.trim()).filter(Boolean)
  if (activeSecrets.length === 0) {
    return { valid: false, reason: 'missing_secret' }
  }

  let ts: string | null = null
  const h1Signatures: string[] = []

  for (const part of signatureHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key === 'ts' && val) {
      ts = val
    } else if (key === 'h1' && /^[a-fA-F0-9]+$/.test(val)) {
      h1Signatures.push(val.toLowerCase())
    }
  }

  if (!ts || !/^\d+$/.test(ts) || h1Signatures.length === 0) {
    return { valid: false, reason: 'malformed_header' }
  }

  const tsSeconds = Number.parseInt(ts, 10)
  const nowSeconds = Math.floor(nowMs / 1000)
  if (!Number.isFinite(tsSeconds) || Math.abs(nowSeconds - tsSeconds) > maxSkewSeconds) {
    return { valid: false, reason: 'timestamp_skew' }
  }

  const signedPayload = `${ts}:${rawBody}`

  for (const secret of activeSecrets) {
    const expected = crypto.createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex')
    for (const candidate of h1Signatures) {
      if (safeEqualHex(expected, candidate)) {
        return { valid: true }
      }
    }
  }

  return { valid: false, reason: 'mismatch' }
}

/**
 * Checks that a state-changing browser request comes from the same Origin/Host.
 */
export function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!origin || !host) return false
  try {
    const originUrl = new URL(origin)
    return originUrl.host.toLowerCase() === host.toLowerCase()
  } catch {
    return false
  }
}

export function normalizePaymentReference(ref: string): string {
  return ref.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function hashForKey(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase(), 'utf8').digest('hex').slice(0, 32)
}

// ── Zod Input Validation Schemas ────────────────────────────────────────────

export const nprCheckoutSchema = z.object({
  productSlug: z.enum(['stockbill', 'planning-bord', 'the-planning-bord']),
  planCode: z.enum(['STD', 'PACK', 'SINGLE', 'PRO', 'ENT']),
  interval: z.enum(['one_time', 'month', 'year']),
  paymentMethod: z.enum(['esewa', 'khalti', 'fonepay', 'bank']),
  paymentReference: z
    .string()
    .trim()
    .min(4, 'Enter the payment reference or transaction ID from your receipt.')
    .max(80, 'Payment reference is too long.'),
  customerName: z.string().trim().min(2, 'Enter your full name.').max(120),
  customerEmail: z.string().trim().email('Enter a valid email address.').max(160).transform((v) => v.toLowerCase()),
  businessName: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
})

export const paddleCheckoutSchema = z.object({
  productSlug: z.enum(['stockbill', 'planning-bord', 'the-planning-bord']),
  planCode: z.enum(['STD', 'PACK', 'SINGLE', 'PRO', 'ENT']),
  interval: z.enum(['one_time', 'month', 'year']),
  paymentMethod: z.literal('paddle'),
  customerName: z.string().trim().max(120).optional().default(''),
  customerEmail: z
    .string()
    .trim()
    .max(160)
    .optional()
    .default('')
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Enter a valid email address.')
    .transform((v) => v.toLowerCase()),
})

export const requestCodeSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(160).transform((v) => v.toLowerCase()),
  purpose: z.enum(['account', 'admin']).default('account'),
})

export const verifyCodeSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(160).transform((v) => v.toLowerCase()),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
  purpose: z.enum(['account', 'admin']).default('account'),
})

export const adminRejectSchema = z.object({
  reason: z.string().trim().min(3, 'Enter a brief rejection reason for the customer.').max(400),
})

export const reissueSchema = z.object({
  orderId: z.string().trim().min(1).max(100),
})

export const contactSchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your full name.').max(120),
    email: z.string().trim().max(160).optional().default(''),
    phone: z.string().trim().max(40).optional().default(''),
    businessName: z.string().trim().max(120).optional().default(''),
    product: z.string().trim().max(80).optional().default(''),
    topic: z.enum([
      'Licensing',
      'Support',
      'Custom Setup',
      'Trial Installer',
      'Live Walkthrough',
      'License Recovery',
    ]),
    message: z.string().trim().min(6, 'Please add a short note or details.').max(2500),
  })
  .superRefine((val, ctx) => {
    const emailValid = val.email ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.email) : false
    const phoneValid = val.phone.length >= 7
    if (!emailValid && !phoneValid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please enter a valid email address or phone/WhatsApp number.',
        path: ['email'],
      })
    }
  })

export const waitlistSchema = z.object({
  email: z.string().trim().email('Invalid email address.').max(160).transform((v) => v.toLowerCase()),
  productCode: z.string().trim().max(60).optional(),
})
