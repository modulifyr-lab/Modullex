// ─────────────────────────────────────────────
// Modullex — Environment & Runtime Configuration
// ─────────────────────────────────────────────

export type PaymentGatewayId = 'esewa' | 'khalti' | 'fonepay' | 'bank'

export interface NprGatewayConfig {
  id: PaymentGatewayId
  label: string
  accountName: string
  accountNumber: string
  bankName?: string
  branch?: string
  qrImageUrl?: string
  instructions?: string
}

export interface LegalConfig {
  entityName: string
  parentBrand: string
  proprietor: string
  address: string
  country: string
  governingLaw: string
  jurisdiction: string
  supportEmail: string
  privacyEmail: string
  refundWindowDays: number
  refundPolicyNote: string
}

export interface TaxConfig {
  included: boolean
  label: string
  note: string
}

export function getBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_BASE_URL ?? 'https://modullex.modulifyr.com').trim()
  return raw.replace(/\/+$/, '')
}

export function getReleasesBaseUrl(): string {
  return (process.env.RELEASES_BASE_URL ?? process.env.NEXT_PUBLIC_RELEASES_BASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '')
}

export function getGitHubReleasesToken(): string {
  return (process.env.GITHUB_RELEASES_TOKEN ?? '').trim()
}

export function getGitHubReleaseRepo(productSlug: 'stockbill' | 'planning-bord'): string {
  const raw =
    productSlug === 'stockbill'
      ? (process.env.GITHUB_REPO_STOCKBILL ?? '')
      : (process.env.GITHUB_REPO_PLANNING_BORD ?? '')
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, '')
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed) ? trimmed : ''
}

export function getMinReleaseVersion(productSlug: 'stockbill' | 'planning-bord'): string {
  const raw =
    productSlug === 'stockbill'
      ? (process.env.MIN_VERSION_STOCKBILL ?? '')
      : (process.env.MIN_VERSION_PLANNING_BORD ?? '')
  return raw.trim()
}

export function getOwnerEmails(): string[] {
  const raw = process.env.OWNER_EMAILS ?? ''
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function isOwnerEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase()
  if (!normalized) return false
  return getOwnerEmails().includes(normalized)
}

export function shouldTrustProxyHeaders(): boolean {
  return process.env.TRUST_PROXY_HEADERS === 'true'
}

export function isFoundingOfferEnabled(): boolean {
  return process.env.STOCKBILL_FOUNDING_ENABLED === 'true'
}

export const STOCKBILL_FOUNDING_LIMIT = 20

export function getTaxConfig(): TaxConfig {
  const included = process.env.TAX_INCLUDED === 'true'
  const customNote = (process.env.NEXT_PUBLIC_TAX_NOTE ?? '').trim()
  if (customNote) {
    return {
      included,
      label: included ? 'Taxes included' : 'Taxes may apply',
      note: customNote,
    }
  }
  return {
    included,
    label: included ? 'VAT / tax included' : 'Plus applicable taxes at checkout',
    note: included
      ? 'Listed prices include applicable taxes.'
      : 'International USD orders via Paddle include calculated VAT/sales tax at checkout. NPR orders list base price unless otherwise invoiced.',
  }
}

export function getLegalConfig(): LegalConfig {
  return {
    entityName: (process.env.LEGAL_ENTITY_NAME ?? 'Modullex').trim(),
    parentBrand: (process.env.LEGAL_PARENT_BRAND ?? 'Modulifyr').trim(),
    proprietor: (process.env.LEGAL_PROPRIETOR ?? 'Rijan Mainali').trim(),
    address: (process.env.LEGAL_ADDRESS ?? 'Birtamode, Jhapa, Nepal').trim(),
    country: (process.env.LEGAL_COUNTRY ?? 'Nepal').trim(),
    governingLaw: (process.env.LEGAL_GOVERNING_LAW ?? 'Laws of Nepal').trim(),
    jurisdiction: (process.env.LEGAL_JURISDICTION ?? 'Jhapa, Nepal').trim(),
    supportEmail: (process.env.SUPPORT_EMAIL ?? process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? '').trim(),
    privacyEmail: (process.env.PRIVACY_EMAIL ?? process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? '').trim(),
    refundWindowDays: Math.max(
      0,
      Number.parseInt(process.env.REFUND_WINDOW_DAYS ?? '14', 10) || 14
    ),
    refundPolicyNote: (
      process.env.REFUND_POLICY_NOTE ??
      'International card orders processed by Paddle follow Paddle buyer refund rules alongside this policy window.'
    ).trim(),
  }
}

/**
 * Only returns gateways whose required real receiving details are configured.
 * Unconfigured gateways are omitted completely—no placeholder numbers or fake QRs.
 */
export function getConfiguredNprGateways(): NprGatewayConfig[] {
  const gateways: NprGatewayConfig[] = []

  const esewaNumber = (process.env.NPR_ESEWA_ID ?? '').trim()
  const esewaName = (process.env.NPR_ESEWA_NAME ?? '').trim()
  if (esewaNumber && esewaName) {
    gateways.push({
      id: 'esewa',
      label: 'eSewa',
      accountName: esewaName,
      accountNumber: esewaNumber,
      qrImageUrl: (process.env.NPR_ESEWA_QR_URL ?? '').trim() || undefined,
      instructions: (process.env.NPR_ESEWA_INSTRUCTIONS ?? '').trim() || undefined,
    })
  }

  const khaltiNumber = (process.env.NPR_KHALTI_ID ?? '').trim()
  const khaltiName = (process.env.NPR_KHALTI_NAME ?? '').trim()
  if (khaltiNumber && khaltiName) {
    gateways.push({
      id: 'khalti',
      label: 'Khalti',
      accountName: khaltiName,
      accountNumber: khaltiNumber,
      qrImageUrl: (process.env.NPR_KHALTI_QR_URL ?? '').trim() || undefined,
      instructions: (process.env.NPR_KHALTI_INSTRUCTIONS ?? '').trim() || undefined,
    })
  }

  const fonepayName = (process.env.NPR_FONEPAY_NAME ?? '').trim()
  const fonepayQr = (process.env.NPR_FONEPAY_QR_URL ?? '').trim()
  const fonepayId = (process.env.NPR_FONEPAY_ID ?? '').trim()
  if (fonepayName && (fonepayQr || fonepayId)) {
    gateways.push({
      id: 'fonepay',
      label: 'Fonepay QR',
      accountName: fonepayName,
      accountNumber: fonepayId,
      qrImageUrl: fonepayQr || undefined,
      instructions: (process.env.NPR_FONEPAY_INSTRUCTIONS ?? '').trim() || undefined,
    })
  }

  const bankName = (process.env.NPR_BANK_NAME ?? '').trim()
  const bankAccountName = (process.env.NPR_BANK_ACCOUNT_NAME ?? '').trim()
  const bankAccountNumber = (process.env.NPR_BANK_ACCOUNT_NUMBER ?? '').trim()
  if (bankName && bankAccountName && bankAccountNumber) {
    gateways.push({
      id: 'bank',
      label: 'Bank / ConnectIPS',
      bankName,
      branch: (process.env.NPR_BANK_BRANCH ?? '').trim() || undefined,
      accountName: bankAccountName,
      accountNumber: bankAccountNumber,
      qrImageUrl: (process.env.NPR_BANK_QR_URL ?? '').trim() || undefined,
      instructions: (process.env.NPR_BANK_INSTRUCTIONS ?? '').trim() || undefined,
    })
  }

  return gateways
}

export function getPublicNprGateways(): NprGatewayConfig[] {
  return getConfiguredNprGateways()
}

export function getWhatsAppNumber(): string {
  const digits = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '')
  return digits
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function getMissingDatabaseEnvVars(): string[] {
  const missing: string[] = []
  const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim()
  if (!isValidHttpUrl(url)) {
    missing.push('SUPABASE_URL')
  }
  if (!(process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()) {
    missing.push('SUPABASE_SERVICE_ROLE_KEY')
  }
  return missing
}

export function isDatabaseConfigured(): boolean {
  return getMissingDatabaseEnvVars().length === 0
}

export function getMissingAuthEnvVars(): string[] {
  const missing: string[] = []
  if (!(process.env.AUTH_SECRET ?? '').trim()) {
    missing.push('AUTH_SECRET')
  }
  return missing
}

export function getMissingEmailEnvVars(): string[] {
  const missing: string[] = []
  if (!(process.env.SMTP_HOST ?? '').trim()) {
    missing.push('SMTP_HOST')
  }
  if (!(process.env.SMTP_USER ?? '').trim()) {
    missing.push('SMTP_USER')
  }
  if (!(process.env.SMTP_PASS ?? '').trim()) {
    missing.push('SMTP_PASS')
  }
  return missing
}

export function getMissingLicenseServerEnvVars(): string[] {
  const missing: string[] = []
  const baseUrl = (process.env.LICENSE_SERVER_BASE_URL ?? '').trim()
  if (!isValidHttpUrl(baseUrl)) {
    missing.push('LICENSE_SERVER_BASE_URL')
  }
  if (!(process.env.LICENSE_SERVER_SERVICE_KEY ?? '').trim()) {
    missing.push('LICENSE_SERVER_SERVICE_KEY')
  }
  return missing
}

export function getMissingPaddleEnvVars(): string[] {
  const missing: string[] = []
  if (!getPaddleApiKey()) {
    missing.push('PADDLE_API_KEY')
  }
  if (!getPaddleClientToken()) {
    missing.push('NEXT_PUBLIC_PADDLE_CLIENT_TOKEN')
  }
  if (getPaddleWebhookSecrets().length === 0) {
    missing.push('PADDLE_WEBHOOK_SECRET')
  }
  return missing
}

export function getMissingPaddleServerCheckoutEnvVars(): string[] {
  const missing: string[] = []
  if (!getPaddleApiKey()) {
    missing.push('PADDLE_API_KEY')
  }
  if (!getPaddleClientToken()) {
    missing.push('NEXT_PUBLIC_PADDLE_CLIENT_TOKEN')
  }
  return missing
}

export function isPaddleServerCheckoutConfigured(): boolean {
  return getMissingPaddleServerCheckoutEnvVars().length === 0
}

export interface ConfigHealthReport {
  status: 'ok' | 'degraded'
  missing: string[]
}

/**
 * Returns only overall status and missing environment variable NAMES (never values)
 * across database, auth secret, email, license server, and Paddle.
 */
export function getConfigHealthReport(): ConfigHealthReport {
  const missing = [
    ...getMissingDatabaseEnvVars(),
    ...getMissingAuthEnvVars(),
    ...getMissingEmailEnvVars(),
    ...getMissingLicenseServerEnvVars(),
    ...getMissingPaddleEnvVars(),
  ]
  return {
    status: missing.length === 0 ? 'ok' : 'degraded',
    missing,
  }
}

export function getSupabaseUrl(): string {
  return (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim()
}

export function getSupabaseServiceRoleKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()
}

export function isProductionMode(): boolean {
  return process.env.NODE_ENV === 'production'
}

export function isDevelopmentMode(): boolean {
  return process.env.NODE_ENV === 'development'
}

export function getLicenseServerConfig(): { baseUrl: string; serviceKey: string } {
  const baseUrl = (process.env.LICENSE_SERVER_BASE_URL ?? '').trim().replace(/\/+$/, '')
  const serviceKey = (process.env.LICENSE_SERVER_SERVICE_KEY ?? '').trim()
  return { baseUrl, serviceKey }
}

export function getPaddleEnvironment(): 'sandbox' | 'production' {
  return process.env.NEXT_PUBLIC_PADDLE_ENV === 'sandbox' ? 'sandbox' : 'production'
}

export function getPaddleApiBaseUrl(): string {
  return getPaddleEnvironment() === 'sandbox'
    ? 'https://sandbox-api.paddle.com'
    : 'https://api.paddle.com'
}

export function getPaddleApiKey(): string {
  return (process.env.PADDLE_API_KEY ?? '').trim()
}

export function getPaddleClientToken(): string {
  return (process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? '').trim()
}

export function getPaddleWebhookSecrets(): string[] {
  const raw = process.env.PADDLE_WEBHOOK_SECRET ?? ''
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function getAuthSecret(): string {
  const configured = (process.env.AUTH_SECRET ?? '').trim()
  if (configured) return configured
  if (isProductionMode()) {
    throw new Error('Missing required environment variable in production: AUTH_SECRET')
  }
  return 'dev-only-ephemeral-modullex-secret-do-not-use-in-prod'
}
