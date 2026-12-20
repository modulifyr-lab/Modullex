import { NextRequest, NextResponse } from 'next/server'
import { attachSessionCookie, createAuthSession, verifyOtpForEmail } from '@/lib/auth'
import { isOwnerEmail } from '@/lib/config'
import { getStore } from '@/lib/db'
import { handleDatabaseConfigError, requireDatabaseOrResponse } from '@/lib/db-guard'
import { getClientIp, hashForKey, logError, verifyCodeSchema } from '@/lib/security'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  try {
    const ip = getClientIp(req)
    const store = getStore()

    const ipAllowed = await store.checkRateLimit(`otp:verify:ip:${hashForKey(ip)}`, 15, 900)
    if (!ipAllowed) {
      return NextResponse.json(
        { success: false, message: 'Too many verification attempts. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => null)
    const parsed = verifyCodeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message ?? 'Invalid code format.' },
        { status: 400 }
      )
    }

    const { email, code, purpose } = parsed.data

    const emailAllowed = await store.checkRateLimit(
      `otp:verify:email:${purpose}:${hashForKey(email)}`,
      8,
      900
    )
    if (!emailAllowed) {
      return NextResponse.json(
        { success: false, message: 'Too many verification attempts for this email. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    if (purpose === 'admin' && !isOwnerEmail(email)) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired verification code.' },
        { status: 401 }
      )
    }

    const check = await verifyOtpForEmail(email, purpose, code)
    if (!check.ok) {
      const msg =
        check.reason === 'expired'
          ? 'This verification code has expired. Request a new code.'
          : check.reason === 'too_many_attempts'
            ? 'Too many incorrect attempts. Request a new code.'
            : 'Invalid or expired verification code.'
      return NextResponse.json({ success: false, message: msg }, { status: 401 })
    }

    const { token, session } = await createAuthSession(email, purpose)
    const res = NextResponse.json(
      {
        success: true,
        email: session.email,
        scope: session.scope,
        csrfToken: session.csrf_token,
      },
      { status: 200 }
    )
    attachSessionCookie(res, purpose, token)
    return res
  } catch (err) {
    const dbErr = handleDatabaseConfigError(err)
    if (dbErr) return dbErr

    logError('auth.verify_code_error', { error: err instanceof Error ? err.message : 'unknown' })
    return NextResponse.json(
      { success: false, message: 'Could not verify code right now.' },
      { status: 500 }
    )
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}
