import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import type { ApiResponse, ContactPayload } from '@/lib/types'

const ipLimits = new Map<string, { count: number; windowStart: number }>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const entry = ipLimits.get(ip)
  if (!entry || now - entry.windowStart > 60_000) {
    ipLimits.set(ip, { count: 1, windowStart: now })
    return false
  }
  if (entry.count >= 5) return true
  entry.count++
  return false
}

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'
  )
}

const VALID_TOPICS: ContactPayload['topic'][] = [
  'Licensing',
  'Support',
  'Custom Setup',
]

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse>> {
  try {
    const ip = getClientIp(req)
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { success: false, message: 'Too many requests. Please wait a minute.' },
        { status: 429 }
      )
    }

    const body = (await req.json().catch(() => null)) as Partial<ContactPayload> | null
    const name = (body?.name ?? '').trim()
    const email = (body?.email ?? '').trim().toLowerCase()
    const topic = body?.topic
    const message = (body?.message ?? '').trim()

    if (!name || name.length < 2) {
      return NextResponse.json(
        { success: false, message: 'Please enter your name.' },
        { status: 400 }
      )
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json(
        { success: false, message: 'Please enter a valid email address.' },
        { status: 400 }
      )
    }

    if (!topic || !VALID_TOPICS.includes(topic)) {
      return NextResponse.json(
        { success: false, message: 'Please select a valid topic.' },
        { status: 400 }
      )
    }

    if (!message || message.length < 10) {
      return NextResponse.json(
        { success: false, message: 'Please enter a message (at least 10 characters).' },
        { status: 400 }
      )
    }

    const smtpConfigured = Boolean(
      process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS &&
        process.env.NOTIFY_EMAIL
    )

    if (smtpConfigured) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })

      await transporter.sendMail({
        from: `"Modullex by Modulifyr" <${process.env.SMTP_USER}>`,
        replyTo: email,
        to: process.env.NOTIFY_EMAIL,
        subject: `[Modullex · ${topic}] Inquiry from ${name}`,
        text: [
          `Topic: ${topic}`,
          `Name:  ${name}`,
          `Email: ${email}`,
          `IP:    ${ip}`,
          '',
          'Message:',
          message,
        ].join('\n'),
      })
    } else {
      console.warn('[contact] SMTP not configured — inquiry received:', {
        name,
        email,
        topic,
      })
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Message received. A Modulifyr engineer will reply within 1 business day.',
      },
      { status: 200 }
    )
  } catch (err) {
    console.error('[contact] Error:', err)
    return NextResponse.json(
      { success: false, message: 'Server error. Please try again later.' },
      { status: 500 }
    )
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}
