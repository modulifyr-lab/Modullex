import { NextRequest, NextResponse } from 'next/server'
import { getStore } from '@/lib/db'
import { handleDatabaseConfigError, requireDatabaseOrResponse } from '@/lib/db-guard'
import { escapeHtml, getOwnerAlertRecipients, sendEmail } from '@/lib/email'
import { getClientIp, hashForKey, logError, waitlistSchema } from '@/lib/security'
import type { ApiResponse } from '@/lib/types'

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse>> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable as NextResponse<ApiResponse>

  try {
    const ip = getClientIp(req)
    const store = getStore()

    const allowed = await store.checkRateLimit(`waitlist:ip:${hashForKey(ip)}`, 4, 300)
    if (!allowed) {
      return NextResponse.json(
        { success: false, message: 'Too many attempts. Try again later.' },
        { status: 429 }
      )
    }

    const rawBody = await req.json().catch(() => null)
    const parsed = waitlistSchema.safeParse(rawBody)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: 'Invalid email address.' },
        { status: 400 }
      )
    }

    const { email, productCode } = parsed.data
    const isNew = await store.saveWaitlistEntry(email, productCode ?? null)

    if (!isNew) {
      return NextResponse.json({ success: true, message: 'Registered successfully.' }, { status: 200 })
    }

    const recipients = getOwnerAlertRecipients()
    if (recipients.length > 0) {
      const html = `<div style="font-family:Inter,Arial,sans-serif;padding:20px;background:#121212;color:#f5f5f5;">
        <h2 style="margin:0 0 12px;color:#2fb8c8;">Release List Signup</h2>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        ${productCode ? `<p><strong>Product:</strong> ${escapeHtml(productCode)}</p>` : ''}
        <p><strong>Time:</strong> ${escapeHtml(new Date().toISOString())}</p>
      </div>`

      await sendEmail({
        to: recipients,
        subject: `[Modullex] New Release List Signup${productCode ? ` — ${productCode}` : ''}`,
        text: `New release list signup\nEmail: ${email}\n${productCode ? `Product: ${productCode}\n` : ''}`,
        html,
      }).catch(() => undefined)
    }

    return NextResponse.json({ success: true, message: 'Registered successfully.' }, { status: 200 })
  } catch (err) {
    const dbErr = handleDatabaseConfigError(err)
    if (dbErr) return dbErr as NextResponse<ApiResponse>

    logError('waitlist.error', { error: err instanceof Error ? err.message : 'unknown' })
    return NextResponse.json(
      { success: false, message: 'Server error. Try again later.' },
      { status: 500 }
    )
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}