// ─────────────────────────────────────────────
// Modullex — Email Delivery & Escaped HTML Templates
// • Escapes ALL dynamic values inserted into HTML emails.
// • Never logs emails, keys, OTP codes, or payment references.
// ─────────────────────────────────────────────

import nodemailer from 'nodemailer'
import { getBaseUrl, getOwnerEmails } from './config'
import { formatSeatCount } from './pricing'
import { logWarn } from './security'

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export interface EmailMessage {
  to: string | string[]
  subject: string
  text: string
  html: string
  replyTo?: string
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  )
}

function getFromAddress(): string {
  const fromEmail = process.env.SMTP_FROM ?? process.env.SMTP_USER ?? 'no-reply@modullex.modulifyr.com'
  return `"Modullex" <${fromEmail}>`
}

export type EmailSender = (msg: EmailMessage) => Promise<void>
let injectedSenderForTests: EmailSender | null = null

export function __setEmailSenderForTesting(sender: EmailSender | null): void {
  injectedSenderForTests = sender
}

export async function sendEmail(msg: EmailMessage): Promise<void> {
  if (injectedSenderForTests) {
    await injectedSenderForTests(msg)
    return
  }

  if (!isSmtpConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMTP is not configured in production.')
    }
    logWarn('email.skipped_unconfigured_smtp', { subjectPrefix: msg.subject.slice(0, 40) })
    return
  }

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
    from: getFromAddress(),
    to: msg.to,
    replyTo: msg.replyTo,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
  })
}

function wrapHtml(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#0a0a0a;color:#f5f5f5;font-family:Inter,Arial,sans-serif;line-height:1.6;">
    <div style="max-width:560px;margin:0 auto;background:#121212;border:1px solid #262626;padding:28px;">
      <p style="margin:0 0 18px;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#f5b52e;">
        Modullex
      </p>
      <h1 style="margin:0 0 16px;font-size:20px;font-weight:600;color:#ffffff;">${escapeHtml(title)}</h1>
      ${bodyHtml}
      <p style="margin:28px 0 0;padding-top:16px;border-top:1px solid #262626;font-size:12px;color:#8a8a8a;">
        Modullex · ${escapeHtml(getBaseUrl())}
      </p>
    </div>
  </body>
</html>`
}

export function getOwnerAlertRecipients(): string[] {
  const owners = getOwnerEmails()
  if (owners.length > 0) return owners
  const notify = (process.env.NOTIFY_EMAIL ?? '').trim()
  return notify ? [notify] : []
}

export async function sendCustomerPendingOrderEmail(params: {
  to: string
  customerName: string
  productName: string
  planName: string
  seats?: number
  amountLabel: string
  paymentMethodLabel: string
  orderId: string
}): Promise<void> {
  const seatLabel = typeof params.seats === 'number' ? formatSeatCount(params.seats) : null
  const text = [
    `Hello ${params.customerName},`,
    '',
    'We received your order request and payment reference.',
    `Order ID: ${params.orderId}`,
    `Product: ${params.productName} (${params.planName})`,
    ...(seatLabel ? [`Seats: ${seatLabel}`] : []),
    `Amount: ${params.amountLabel}`,
    `Payment method: ${params.paymentMethodLabel}`,
    '',
    'Your payment is pending manual verification against our receiving account. Once confirmed, your license key will be sent to this email address.',
  ].join('\n')

  const html = wrapHtml(
    'Order received — awaiting verification',
    `<p>Hello ${escapeHtml(params.customerName)},</p>
     <p>We received your order request and payment reference. Our team will verify the payment against our receiving account and email your license key once confirmed.</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
       <tr><td style="padding:6px 0;color:#999;">Order ID</td><td style="padding:6px 0;">${escapeHtml(params.orderId)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Product</td><td style="padding:6px 0;">${escapeHtml(params.productName)} (${escapeHtml(params.planName)})</td></tr>
       ${seatLabel ? `<tr><td style="padding:6px 0;color:#999;">Seats</td><td style="padding:6px 0;">${escapeHtml(seatLabel)}</td></tr>` : ''}
       <tr><td style="padding:6px 0;color:#999;">Amount</td><td style="padding:6px 0;">${escapeHtml(params.amountLabel)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Method</td><td style="padding:6px 0;">${escapeHtml(params.paymentMethodLabel)}</td></tr>
     </table>`
  )

  await sendEmail({
    to: params.to,
    subject: `[Modullex] Order received — pending verification`,
    text,
    html,
  })
}

export async function sendOwnerNewOrderAlert(params: {
  orderId: string
  productName: string
  planName: string
  seats?: number
  amountLabel: string
  paymentMethodLabel: string
  paymentReference: string
  customerName: string
  customerEmail: string
}): Promise<void> {
  const recipients = getOwnerAlertRecipients()
  if (recipients.length === 0) return
  const adminUrl = `${getBaseUrl()}/admin/orders`
  const seatLabel = typeof params.seats === 'number' ? formatSeatCount(params.seats) : null

  const text = [
    'A new NPR order requires manual payment verification.',
    `Order ID: ${params.orderId}`,
    `Product: ${params.productName} (${params.planName})`,
    ...(seatLabel ? [`Seats: ${seatLabel}`] : []),
    `Expected amount: ${params.amountLabel}`,
    `Method: ${params.paymentMethodLabel}`,
    `Reference: ${params.paymentReference}`,
    `Customer: ${params.customerName} <${params.customerEmail}>`,
    '',
    `Review and approve/reject: ${adminUrl}`,
  ].join('\n')

  const html = wrapHtml(
    'New order pending verification',
    `<p>A new NPR order requires manual verification against your receiving account.</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
       <tr><td style="padding:6px 0;color:#999;">Order ID</td><td style="padding:6px 0;">${escapeHtml(params.orderId)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Product</td><td style="padding:6px 0;">${escapeHtml(params.productName)} (${escapeHtml(params.planName)})</td></tr>
       ${seatLabel ? `<tr><td style="padding:6px 0;color:#999;">Seats</td><td style="padding:6px 0;">${escapeHtml(seatLabel)}</td></tr>` : ''}
       <tr><td style="padding:6px 0;color:#999;">Expected amount</td><td style="padding:6px 0;">${escapeHtml(params.amountLabel)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Method</td><td style="padding:6px 0;">${escapeHtml(params.paymentMethodLabel)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Reference</td><td style="padding:6px 0;">${escapeHtml(params.paymentReference)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Customer</td><td style="padding:6px 0;">${escapeHtml(params.customerName)} (${escapeHtml(params.customerEmail)})</td></tr>
     </table>
     <p style="margin-top:20px;"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;padding:10px 18px;background:#f5b52e;color:#0a0a0a;text-decoration:none;font-weight:600;">Open Orders Admin</a></p>`
  )

  await sendEmail({
    to: recipients,
    subject: `[Modullex Admin] New order awaiting verification`,
    text,
    html,
  })
}

export async function sendLicenseDeliveryEmail(params: {
  to: string
  customerName: string
  productName: string
  planName: string
  seats?: number
  licenseKey: string
  orderId: string
  expiresAt: string | null
  updatesUntil: string | null
  isReissue?: boolean
}): Promise<void> {
  const accountUrl = `${getBaseUrl()}/account`
  const seatLabel = typeof params.seats === 'number' ? formatSeatCount(params.seats) : null
  const title = params.isReissue
    ? `Your new ${params.productName} license key`
    : `Your ${params.productName} license key`

  const warningText = params.isReissue
    ? 'Important: Your previous license key has been revoked and will stop working on future checks.'
    : 'Keep this email safe. For security, we do not store your full key on our website.'

  const expiryLine = params.expiresAt
    ? `Subscription valid until: ${params.expiresAt}`
    : params.updatesUntil
      ? `Perpetual license · Updates included until: ${params.updatesUntil}`
      : 'License active'

  const text = [
    `Hello ${params.customerName},`,
    '',
    warningText,
    '',
    `Product: ${params.productName} (${params.planName})`,
    ...(seatLabel ? [`Seats: ${seatLabel}`] : []),
    `Order ID: ${params.orderId}`,
    `License key: ${params.licenseKey}`,
    expiryLine,
    '',
    `Manage your orders and downloads: ${accountUrl}`,
  ].join('\n')

  const html = wrapHtml(
    title,
    `<p>Hello ${escapeHtml(params.customerName)},</p>
     <p>${escapeHtml(warningText)}</p>
     <div style="margin:18px 0;padding:16px;background:#0a0a0a;border:1px solid #f5b52e;font-family:'JetBrains Mono',monospace;font-size:16px;color:#f5b52e;word-break:break-all;">
       ${escapeHtml(params.licenseKey)}
     </div>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
       <tr><td style="padding:6px 0;color:#999;">Product</td><td style="padding:6px 0;">${escapeHtml(params.productName)} (${escapeHtml(params.planName)})</td></tr>
       ${seatLabel ? `<tr><td style="padding:6px 0;color:#999;">Seats</td><td style="padding:6px 0;">${escapeHtml(seatLabel)}</td></tr>` : ''}
       <tr><td style="padding:6px 0;color:#999;">Order ID</td><td style="padding:6px 0;">${escapeHtml(params.orderId)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Term</td><td style="padding:6px 0;">${escapeHtml(expiryLine)}</td></tr>
     </table>
     <p style="margin-top:20px;"><a href="${escapeHtml(accountUrl)}" style="display:inline-block;padding:10px 18px;background:#2fb8c8;color:#0a0a0a;text-decoration:none;font-weight:600;">Open My Account</a></p>`
  )

  await sendEmail({
    to: params.to,
    subject: params.isReissue
      ? `[Modullex] New license key issued — ${params.productName}`
      : `[Modullex] Your license key — ${params.productName}`,
    text,
    html,
  })
}

export async function sendOrderRejectedEmail(params: {
  to: string
  customerName: string
  productName: string
  planName: string
  seats?: number
  orderId: string
  reason: string
}): Promise<void> {
  const seatLabel = typeof params.seats === 'number' ? formatSeatCount(params.seats) : null
  const text = [
    `Hello ${params.customerName},`,
    '',
    `We could not verify payment for your order ${params.orderId} (${params.productName} - ${params.planName}${seatLabel ? `, ${seatLabel}` : ''}).`,
    `Reason: ${params.reason}`,
    '',
    'If you believe this is an error, reply to this email or contact us with your payment receipt.',
  ].join('\n')

  const html = wrapHtml(
    'Payment verification could not be completed',
    `<p>Hello ${escapeHtml(params.customerName)},</p>
     <p>We could not verify payment for your order <strong>${escapeHtml(params.orderId)}</strong> (${escapeHtml(params.productName)} — ${escapeHtml(params.planName)}${seatLabel ? `, ${escapeHtml(seatLabel)}` : ''}).</p>
     <p style="padding:12px 14px;background:#1d1212;border:1px solid #ef4444;color:#fca5a5;">Reason: ${escapeHtml(params.reason)}</p>
     <p>If you believe this is an error, please contact us with your payment receipt.</p>`
  )

  await sendEmail({
    to: params.to,
    subject: `[Modullex] Order update — verification issue`,
    text,
    html,
  })
}

export async function sendOwnerFulfilmentFailedAlert(params: {
  orderId: string
  source: 'admin_approve' | 'paddle_webhook'
  reason: string
}): Promise<void> {
  const recipients = getOwnerAlertRecipients()
  if (recipients.length === 0) return
  const adminUrl = `${getBaseUrl()}/admin/orders`

  const text = [
    'URGENT: Order fulfilment failed and needs attention.',
    `Order ID: ${params.orderId}`,
    `Source: ${params.source}`,
    `Reason: ${params.reason}`,
    '',
    `Open Orders Admin to retry: ${adminUrl}`,
  ].join('\n')

  const html = wrapHtml(
    'Fulfilment failed — action required',
    `<p>An order failed during license issuance or email delivery and is marked <strong>fulfilment_failed</strong>.</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
       <tr><td style="padding:6px 0;color:#999;">Order ID</td><td style="padding:6px 0;">${escapeHtml(params.orderId)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Source</td><td style="padding:6px 0;">${escapeHtml(params.source)}</td></tr>
       <tr><td style="padding:6px 0;color:#999;">Reason</td><td style="padding:6px 0;">${escapeHtml(params.reason)}</td></tr>
     </table>
     <p style="margin-top:20px;"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;padding:10px 18px;background:#ef4444;color:#ffffff;text-decoration:none;font-weight:600;">Retry in Orders Admin</a></p>`
  )

  await sendEmail({
    to: recipients,
    subject: `[Modullex ALERT] Fulfilment failed`,
    text,
    html,
  })
}

export async function sendOtpEmail(params: {
  to: string
  code: string
  purpose: 'account' | 'admin'
}): Promise<void> {
  const label = params.purpose === 'admin' ? 'Admin sign-in' : 'Account sign-in'
  const text = [
    `Your Modullex ${label} verification code is: ${params.code}`,
    '',
    'This code expires in 10 minutes and can only be used once.',
    'If you did not request this code, you can ignore this email.',
  ].join('\n')

  const html = wrapHtml(
    `${label} code`,
    `<p>Use this one-time code to sign in. It expires in <strong>10 minutes</strong> and can only be used once.</p>
     <div style="margin:18px 0;padding:16px;background:#0a0a0a;border:1px solid #2fb8c8;font-family:'JetBrains Mono',monospace;font-size:28px;letter-spacing:0.25em;text-align:center;color:#2fb8c8;">
       ${escapeHtml(params.code)}
     </div>
     <p style="font-size:13px;color:#999;">If you did not request this code, you can safely ignore this email.</p>`
  )

  await sendEmail({
    to: params.to,
    subject: `[Modullex] Your verification code`,
    text,
    html,
  })
}
