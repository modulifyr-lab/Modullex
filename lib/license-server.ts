// ─────────────────────────────────────────────
// Modullex — License Server Service API Client
// The external license server is the ONLY source of truth for keys.
// The storefront never generates a license key itself.
// Any non-2xx or timeout is treated strictly as "fulfilment not done".
// ─────────────────────────────────────────────

import { getLicenseServerConfig } from './config'
import type { PlanCode, ProductSlug } from './pricing'

export type LicenseTerm =
  | { interval: 'month' | 'year'; count: number }
  | { perpetual: true; updates_months: number }

export interface IssueLicenseRequest {
  product_slug: ProductSlug
  plan_code: PlanCode
  customer: { name: string; email: string }
  external_ref: string
  seats?: number
  term: LicenseTerm
}

export interface IssueLicenseResponse {
  license_id: string
  key_last4: string
  status: string
  expires_at: string | null
  updates_until: string | null
  key: string
}

export interface ExtendLicenseRequest {
  external_ref?: string
  license_id?: string
  event_id: string
  interval?: 'month' | 'year'
  count?: number
  expires_at?: string
}

export interface RevokeLicenseRequest {
  external_ref: string
  reason: string
}

export interface ReissueLicenseResponse {
  license_id: string
  key_last4: string
  status: string
  expires_at: string | null
  updates_until: string | null
  key: string
}

export interface LicenseActivation {
  device_name?: string
  machine_id?: string
  os?: string
  last_seen_at?: string
}

export interface LicenseSummary {
  license_id: string
  external_ref?: string
  product_slug: string
  plan_code: string
  status: string
  key_last4: string
  seats?: number
  seats_used?: number
  expires_at: string | null
  updates_until: string | null
  activations?: LicenseActivation[]
}

export class LicenseServerError extends Error {
  readonly status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'LicenseServerError'
    this.status = status
  }
}

const DEFAULT_TIMEOUT_MS = 10_000

async function serviceFetch<T>(
  path: string,
  options: { method: 'GET' | 'POST'; body?: unknown; timeoutMs?: number }
): Promise<T> {
  const { baseUrl, serviceKey } = getLicenseServerConfig()
  if (!baseUrl || !serviceKey) {
    throw new LicenseServerError('License server environment variables are not configured.')
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS)

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: options.method,
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
      cache: 'no-store',
    })

    if (!res.ok) {
      throw new LicenseServerError(
        `License server responded with HTTP ${res.status}.`,
        res.status
      )
    }

    const text = await res.text()
    if (!text) return {} as T
    return JSON.parse(text) as T
  } catch (err) {
    if (err instanceof LicenseServerError) throw err
    if (err instanceof Error && err.name === 'AbortError') {
      throw new LicenseServerError('License server request timed out.')
    }
    throw new LicenseServerError('Unable to reach license server.')
  } finally {
    clearTimeout(timer)
  }
}

export async function issueLicense(payload: IssueLicenseRequest): Promise<IssueLicenseResponse> {
  const data = await serviceFetch<IssueLicenseResponse>('/api/v1/service/licenses', {
    method: 'POST',
    body: payload,
  })
  if (!data?.license_id || !data?.key_last4 || !data?.key) {
    throw new LicenseServerError('License server returned an incomplete issuance response.')
  }
  return data
}

export async function ackLicense(licenseId: string): Promise<void> {
  await serviceFetch(`/api/v1/service/licenses/${encodeURIComponent(licenseId)}/ack`, {
    method: 'POST',
    body: {},
  })
}

export async function extendLicense(payload: ExtendLicenseRequest): Promise<void> {
  await serviceFetch('/api/v1/service/licenses/extend', {
    method: 'POST',
    body: payload,
  })
}

export async function revokeLicense(payload: RevokeLicenseRequest): Promise<void> {
  await serviceFetch('/api/v1/service/licenses/revoke', {
    method: 'POST',
    body: payload,
  })
}

export async function reissueLicense(licenseId: string): Promise<ReissueLicenseResponse> {
  const data = await serviceFetch<ReissueLicenseResponse>('/api/v1/service/licenses/reissue', {
    method: 'POST',
    body: { license_id: licenseId },
  })
  if (!data?.license_id || !data?.key_last4 || !data?.key) {
    throw new LicenseServerError('License server returned an incomplete reissue response.')
  }
  return data
}

export async function lookupLicenses(params: {
  external_ref?: string
  email?: string
}): Promise<LicenseSummary[]> {
  const qs = new URLSearchParams()
  if (params.external_ref) qs.set('external_ref', params.external_ref)
  if (params.email) qs.set('email', params.email)
  const data = await serviceFetch<LicenseSummary[] | { licenses?: LicenseSummary[] }>(
    `/api/v1/service/licenses?${qs.toString()}`,
    { method: 'GET' }
  )
  const list = Array.isArray(data) ? data : Array.isArray(data?.licenses) ? data.licenses : []
  // Guarantee no full key ever leaves this lookup helper
  return list.map((item) => ({
    license_id: String(item.license_id),
    external_ref: item.external_ref ? String(item.external_ref) : undefined,
    product_slug: String(item.product_slug ?? ''),
    plan_code: String(item.plan_code ?? ''),
    status: String(item.status ?? ''),
    key_last4: String(item.key_last4 ?? ''),
    seats: typeof item.seats === 'number' ? item.seats : undefined,
    seats_used: typeof item.seats_used === 'number' ? item.seats_used : undefined,
    expires_at: item.expires_at ?? null,
    updates_until: item.updates_until ?? null,
    activations: Array.isArray(item.activations) ? item.activations : [],
  }))
}
