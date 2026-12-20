// ─────────────────────────────────────────────
// Modullex — Email OTP Auth, DB Sessions & CSRF Protection
// • 6-digit OTP via crypto.randomInt, HMAC-SHA256 hashed
// • 10-minute expiry, single-use, max 5 attempts
// • Short DB-backed sessions with HttpOnly Secure SameSite=Lax cookies
// • CSRF token + Origin/Host verification for every state-changing request
// ─────────────────────────────────────────────

import crypto from 'node:crypto'
import type { NextRequest, NextResponse } from 'next/server'
import { getAuthSecret, isOwnerEmail, isProductionMode } from './config'
import { getStore, type SessionRecord } from './db'
import { isSameOriginRequest, safeEqualToken } from './security'

export type AuthScope = 'account' | 'admin'

export const ACCOUNT_COOKIE_NAME = 'mlx_account_session'
export const ADMIN_COOKIE_NAME = 'mlx_admin_session'
export const CSRF_HEADER_NAME = 'x-csrf-token'

const OTP_TTL_MS = 10 * 60 * 1000 // 10 minutes
const OTP_MAX_ATTEMPTS = 5
const ACCOUNT_SESSION_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const ADMIN_SESSION_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString()
}

export function hashOtpCode(email: string, purpose: AuthScope, code: string): string {
  const secret = getAuthSecret()
  return crypto
    .createHmac('sha256', secret)
    .update(`${purpose}:${email.trim().toLowerCase()}:${code.trim()}`, 'utf8')
    .digest('hex')
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex')
}

export function getCookieName(scope: AuthScope): string {
  return scope === 'admin' ? ADMIN_COOKIE_NAME : ACCOUNT_COOKIE_NAME
}

export async function createOtpForEmail(email: string, purpose: AuthScope): Promise<string> {
  const store = getStore()
  const code = generateOtpCode()
  const codeHash = hashOtpCode(email, purpose, code)
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString()
  await store.createOtpChallenge({
    email: email.trim().toLowerCase(),
    purpose,
    code_hash: codeHash,
    expires_at: expiresAt,
    max_attempts: OTP_MAX_ATTEMPTS,
  })
  return code
}

export type VerifyOtpResult =
  | { ok: true }
  | { ok: false; reason: 'invalid' | 'expired' | 'too_many_attempts' | 'already_used' }

export async function verifyOtpForEmail(
  email: string,
  purpose: AuthScope,
  code: string
): Promise<VerifyOtpResult> {
  const store = getStore()
  const challenge = await store.getLatestOtpChallenge(email, purpose)
  if (!challenge) {
    return { ok: false, reason: 'invalid' }
  }
  if (challenge.consumed_at) {
    return { ok: false, reason: 'already_used' }
  }
  if (new Date(challenge.expires_at).getTime() <= Date.now()) {
    return { ok: false, reason: 'expired' }
  }
  if (challenge.attempts >= challenge.max_attempts) {
    return { ok: false, reason: 'too_many_attempts' }
  }

  const expectedHash = hashOtpCode(email, purpose, code)
  if (!safeEqualToken(challenge.code_hash, expectedHash)) {
    const newAttempts = await store.incrementOtpAttempts(challenge.id)
    if (newAttempts >= challenge.max_attempts) {
      return { ok: false, reason: 'too_many_attempts' }
    }
    return { ok: false, reason: 'invalid' }
  }

  const consumed = await store.consumeOtpChallenge(challenge.id)
  if (!consumed) {
    return { ok: false, reason: 'already_used' }
  }

  return { ok: true }
}

export async function createAuthSession(
  email: string,
  scope: AuthScope
): Promise<{ token: string; session: SessionRecord }> {
  const store = getStore()
  const token = crypto.randomBytes(32).toString('hex')
  const tokenHash = hashSessionToken(token)
  const csrfToken = crypto.randomBytes(24).toString('hex')
  const ttl = scope === 'admin' ? ADMIN_SESSION_TTL_MS : ACCOUNT_SESSION_TTL_MS
  const expiresAt = new Date(Date.now() + ttl).toISOString()

  const session = await store.createSession({
    token_hash: tokenHash,
    email: email.trim().toLowerCase(),
    scope,
    csrf_token: csrfToken,
    expires_at: expiresAt,
  })

  return { token, session }
}

export function attachSessionCookie(res: NextResponse, scope: AuthScope, token: string): void {
  const maxAge = Math.floor(
    (scope === 'admin' ? ADMIN_SESSION_TTL_MS : ACCOUNT_SESSION_TTL_MS) / 1000
  )
  res.cookies.set(getCookieName(scope), token, {
    httpOnly: true,
    secure: isProductionMode(),
    sameSite: 'lax',
    path: '/',
    maxAge,
  })
}

export function clearSessionCookie(res: NextResponse, scope: AuthScope): void {
  res.cookies.set(getCookieName(scope), '', {
    httpOnly: true,
    secure: isProductionMode(),
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

export async function getSessionFromRequest(
  req: NextRequest,
  scope: AuthScope
): Promise<SessionRecord | null> {
  const token = req.cookies.get(getCookieName(scope))?.value
  if (!token) return null
  const store = getStore()
  const session = await store.getSessionByTokenHash(hashSessionToken(token))
  if (!session || session.scope !== scope) return null
  if (scope === 'admin' && !isOwnerEmail(session.email)) {
    return null
  }
  return session
}

export async function destroySessionFromRequest(
  req: NextRequest,
  scope: AuthScope
): Promise<void> {
  const token = req.cookies.get(getCookieName(scope))?.value
  if (!token) return
  const store = getStore()
  await store.deleteSessionByTokenHash(hashSessionToken(token))
}

export function verifyCsrf(req: NextRequest, session: SessionRecord): boolean {
  const token = req.headers.get(CSRF_HEADER_NAME) ?? ''
  if (!token || !safeEqualToken(token, session.csrf_token)) {
    return false
  }
  // If an Origin header is present, require same-origin match
  if (req.headers.get('origin') && !isSameOriginRequest(req)) {
    return false
  }
  return true
}
