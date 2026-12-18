import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import type { ApiResponse, WaitlistPayload } from '@/lib/types'

// ── Rate limiting (in-memory, per process) ─────────────────────────────────
// Note: on Vercel serverless this is per cold-start instance.
// For distributed rate limiting, replace with Vercel KV or Upstash Redis.

interface RateLimitEntry { count: number; windowStart: number }
const ipLimits    = new Map<string, RateLimitEntry>()
const RATE_MAX    = 3          // max submissions per window
const RATE_WINDOW = 60_000     // 1 minute in ms

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const entry = ipLimits.get(ip)

  if (!entry || now - entry.windowStart > RATE_WINDOW) {
    ipLimits.set(ip, { count: 1, windowStart: now })
    return false
  }
  if (entry.count >= RATE_MAX) return true
  entry.count++
  return false
}

// ── Duplicate detection (in-memory, per process) ───────────────────────────
// Prevents the same email generating multiple notification emails within the
// same server instance lifetime. Not a substitute for a real DB.
const seenEmails = new Set<string>()

// ── Email validation ───────────────────────────────────────────────────────
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
}

// ── IP extraction ──────────────────────────────────────────────────────────
function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'
  )
}

// ── POST /api/waitlist ─────────────────────────────────────────────────────
export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse>> {
  try {
    const ip = getClientIp(req)

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { success: false, message: 'Too many attempts. Try again later.' },
        { status: 429 }
      )
    }

    const body: WaitlistPayload = await req.json()
    const email       = (body?.email ?? '').trim().toLowerCase()
    const productCode = body?.productCode?.trim() ?? null

    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { success: false, message: 'Invalid email address.' },
        { status: 400 }
      )
    }

    // Silently succeed for duplicates — don't tell the client it's a dup,
    // just don't send another notification email.
    if (seenEmails.has(email)) {
      return NextResponse.json(
        { success: true, message: 'Registered successfully.' },
        { status: 200 }
      )
    }

    seenEmails.add(email)

    // ── Send notification via cPanel SMTP (if configured) ───────────────────
    const smtpConfigured = Boolean(
      process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.NOTIFY_EMAIL
    )

    if (smtpConfigured) {
      const transporter = nodemailer.createTransport({
        host:   process.env.SMTP_HOST,
        port:   Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })

      const productLine = productCode
        ? `<p style="margin-bottom:8px;"><strong>Interested in:</strong> ${productCode}</p>`
        : ''

      await transporter.sendMail({
        from:    `"Modullex by Modulifyr" <${process.env.SMTP_USER}>`,
        to:      process.env.NOTIFY_EMAIL,
        subject: `[Modullex] New Waitlist Signup${productCode ? ` — ${productCode}` : ''}`,
        text: [
          'New waitlist signup:',
          '',
          `Email:       ${email}`,
          productCode ? `Product:     ${productCode}` : null,
          `IP:          ${ip}`,
          `Timestamp:   ${new Date().toISOString()}`,
          `Source:      modullex.modulifyr.com`,
        ].filter(Boolean).join('\n'),
        html: `
          <div style="font-family:monospace;background:#0D0D0D;color:#F5F5F5;padding:32px;border:1px solid #242424;">
            <p style="color:#2FB8C8;font-size:11px;letter-spacing:2px;margin-bottom:24px;">
              MODULLEX BY MODULIFYR — WAITLIST NOTIFICATION
            </p>
            <p style="margin-bottom:8px;"><strong>Email:</strong> ${email}</p>
            ${productLine}
            <p style="margin-bottom:8px;"><strong>IP:</strong> ${ip}</p>
            <p style="margin-bottom:8px;"><strong>Time:</strong> ${new Date().toISOString()}</p>
            <p style="margin-bottom:8px;"><strong>Source:</strong> modullex.modulifyr.com</p>
            <p style="color:#242424;margin-top:32px;font-size:10px;">
              Modulifyr · Birtamode, Jhapa, Nepal
            </p>
          </div>
        `,
      })
    } else {
      console.warn('[waitlist] SMTP not configured — stored signup in memory:', email)
    }

    return NextResponse.json(
      { success: true, message: 'Registered successfully.' },
      { status: 200 }
    )
  } catch (err) {
    console.error('[waitlist] Error:', err)
    return NextResponse.json(
      { success: false, message: 'Server error. Try again later.' },
      { status: 500 }
    )
  }
}

// Block all other HTTP methods
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}