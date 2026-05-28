import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import type { ApiResponse } from '@/lib/types'

// Basic email format check
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse>> {
  try {
    const body = await req.json()
    const email: string = (body?.email ?? '').trim().toLowerCase()

    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { success: false, message: 'Invalid email address.' },
        { status: 400 }
      )
    }

    // ── Send notification email via cPanel SMTP ──
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for 587
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })

    await transporter.sendMail({
      from: `"Modulifyr Virtual" <${process.env.SMTP_USER}>`,
      to: process.env.NOTIFY_EMAIL,
      subject: '[Virtual] New Waitlist Registration',
      text: `New waitlist signup:\n\nEmail: ${email}\nTimestamp: ${new Date().toISOString()}\nSource: virtual.modulifyr.com`,
      html: `
        <div style="font-family:monospace;background:#0D0D0D;color:#F5F5F5;padding:32px;border:1px solid #242424;">
          <p style="color:#2FB8C8;font-size:11px;letter-spacing:2px;margin-bottom:24px;">
            MODULIFYR VIRTUAL — WAITLIST NOTIFICATION
          </p>
          <p style="margin-bottom:8px;"><strong>Email:</strong> ${email}</p>
          <p style="margin-bottom:8px;"><strong>Time:</strong> ${new Date().toISOString()}</p>
          <p style="margin-bottom:8px;"><strong>Source:</strong> virtual.modulifyr.com</p>
          <p style="color:#242424;margin-top:32px;font-size:10px;">
            Modulifyr · Birtamode, Jhapa, Nepal
          </p>
        </div>
      `,
    })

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

// Block all other methods
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 })
}
