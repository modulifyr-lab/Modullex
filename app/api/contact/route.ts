import { NextRequest, NextResponse } from 'next/server'
import { getStore } from '@/lib/db'
import { handleDatabaseConfigError, requireDatabaseOrResponse } from '@/lib/db-guard'
import { escapeHtml, getOwnerAlertRecipients, sendEmail } from '@/lib/email'
import { contactSchema, getClientIp, hashForKey, logError } from '@/lib/security'
import type { ApiResponse } from '@/lib/types'

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse>> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable as NextResponse<ApiResponse>

  try {
    const ip = getClientIp(req)
    const store = getStore()

    const allowed = await store.checkRateLimit(`contact:ip:${hashForKey(ip)}`, 6, 300)
    if (!allowed) {
      return NextResponse.json(
        { success: false, message: 'Too many requests. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    const rawBody = await req.json().catch(() => null)
    const parsed = contactSchema.safeParse(rawBody)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message ?? 'Invalid request details.' },
        { status: 400 }
      )
    }

    const { name, email, phone, businessName, product, topic, message } = parsed.data

    await store
      .saveContactSubmission({
        name,
        email: email || null,
        phone: phone || null,
        business_name: businessName || null,
        product: product || null,
        topic,
        message,
      })
      .catch(() => undefined)

    const recipients = getOwnerAlertRecipients()
    if (recipients.length > 0) {
      const text = [
        `Topic: ${topic}`,
        `Name: ${name}`,
        email ? `Email: ${email}` : null,
        phone ? `Phone/WA: ${phone}` : null,
        businessName ? `Business: ${businessName}` : null,
        product ? `Product: ${product}` : null,
        '',
        'Details:',
        message,
      ]
        .filter(Boolean)
        .join('\n')

      const html = `<div style="font-family:Inter,Arial,sans-serif;padding:20px;background:#121212;color:#f5f5f5;">
        <h2 style="margin:0 0 12px;color:#f5b52e;">Contact Request · ${escapeHtml(topic)}</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        ${email ? `<p><strong>Email:</strong> ${escapeHtml(email)}</p>` : ''}
        ${phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
        ${businessName ? `<p><strong>Business:</strong> ${escapeHtml(businessName)}</p>` : ''}
        ${product ? `<p><strong>Product:</strong> ${escapeHtml(product)}</p>` : ''}
        <p style="white-space:pre-wrap;margin-top:16px;">${escapeHtml(message)}</p>
      </div>`

      await sendEmail({
        to: recipients,
        replyTo: email || undefined,
        subject: `[Modullex · ${topic}] ${product ? `${product} — ` : ''}${name}`,
        text,
        html,
      })
    }

    return NextResponse.json(
      {
        success: true,
        message:
          topic === 'License Recovery'
            ? 'Recovery request received. We will verify your purchase and follow up by email.'
            : 'Message received. Our team will reply directly.',
      },
      { status: 200 }
    )
  } catch (err) {
    const dbErr = handleDatabaseConfigError(err)
    if (dbErr) return dbErr as NextResponse<ApiResponse>

    logError('contact.error', { error: err instanceof Error ? err.message : 'unknown' })
    return NextResponse.json(
      { success: false, message: 'Server error. Please try again later.' },
      { status: 500 }
    )
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}
