import { NextRequest, NextResponse } from 'next/server'
import { createOtpForEmail } from '@/lib/auth'
import { isOwnerEmail } from '@/lib/config'
import { getStore } from '@/lib/db'
import { handleDatabaseConfigError, requireDatabaseOrResponse } from '@/lib/db-guard'
import { sendOtpEmail } from '@/lib/email'
import { getClientIp, hashForKey, logError, requestCodeSchema } from '@/lib/security'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  try {
    const ip = getClientIp(req)
    const store = getStore()

    const ipAllowed = await store.checkRateLimit(`otp:req:ip:${hashForKey(ip)}`, 10, 900)
    if (!ipAllowed) {
      return NextResponse.json(
        { success: false, message: 'Too many code requests. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => null)
    const parsed = requestCodeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message ?? 'Enter a valid email address.' },
        { status: 400 }
      )
    }

    const { email, purpose } = parsed.data

    const emailAllowed = await store.checkRateLimit(
      `otp:req:email:${purpose}:${hashForKey(email)}`,
      4,
      900
    )
    if (!emailAllowed) {
      return NextResponse.json(
        { success: false, message: 'Too many code requests for this email. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    // For admin sign-in, always return the same neutral message so we don't enumerate allow-listed emails
    if (purpose === 'admin' && !isOwnerEmail(email)) {
      return NextResponse.json(
        {
          success: true,
          message: 'If this email is authorized, a 6-digit verification code has been sent.',
        },
        { status: 200 }
      )
    }

    const code = await createOtpForEmail(email, purpose)
    await sendOtpEmail({ to: email, code, purpose })

    return NextResponse.json(
      {
        success: true,
        message: 'A 6-digit verification code has been sent to your email. It expires in 10 minutes.',
      },
      { status: 200 }
    )
  } catch (err) {
    const dbErr = handleDatabaseConfigError(err)
    if (dbErr) return dbErr

    logError('auth.request_code_error', { error: err instanceof Error ? err.message : 'unknown' })
    return NextResponse.json(
      { success: false, message: 'Could not send verification code right now. Please try again.' },
      { status: 500 }
    )
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}
