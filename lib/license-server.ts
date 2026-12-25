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
  already_existed?: boolean
  raw_key?: string | null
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

export interface ReissueLicenseRequest {
  external_ref: string
  event_id: string
}

export interface ReissueLicenseResponse {
  license_id: string
  key_last4: string
  status: string
  expires_at: string | null
  updates_until: string | null
  raw_key: string
}

export interface LicenseActivation {
  device_name?: string
  platform?: string
  last_seen_at?: string
}

export interface LicenseSummary {
  license_id: string
  external_ref?: string
  product_slug?: string
  plan_code?: string
  status: string
  key_last4: string
  max_activations?: number
  seats_used?: number
  expires_at?: string | null
  updates_until?: string | null
  activations?: LicenseActivation[]
}

export class LicenseServerError extends Error {
  readonly status?: number
  readonly code?: string
  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'LicenseServerError'
    this.status = status
    this.code = code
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
      let code: string | undefined
      try {
        const errText = await res.text()
        if (errText) {
          const errJson = JSON.parse(errText) as { code?: unknown; error?: unknown }
          if (typeof errJson?.code === 'string' && errJson.code.trim()) {
            code = errJson.code.trim()
          } else if (typeof errJson?.error === 'string' && errJson.error.trim()) {
            code = errJson.error.trim()
          } else if (
            errJson?.error &&
            typeof errJson.error === 'object' &&
            'code' in errJson.error &&
            typeof (errJson.error as { code?: unknown }).code === 'string'
          ) {
            code = (errJson.error as { code: string }).code.trim()
          }
        }
      } catch {
        // Ignore non-JSON error bodies
      }
      throw new LicenseServerError(
        `License server responded with HTTP ${res.status}.`,
        res.status,
        code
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
  const hasRequiredIds = Boolean(data?.license_id && data?.key_last4)
  const hasRawKey = typeof data?.raw_key === 'string' && data.raw_key.length > 0
  if (!hasRequiredIds || (!hasRawKey && !data?.already_existed)) {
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

export async function reissueLicense(
  payload: ReissueLicenseRequest
): Promise<ReissueLicenseResponse> {
  const data = await serviceFetch<ReissueLicenseResponse>('/api/v1/service/licenses/reissue', {
    method: 'POST',
    body: {
      external_ref: payload.external_ref,
      event_id: payload.event_id,
    },
  })
  if (!data?.license_id || !data?.key_last4 || !data?.raw_key) {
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
  let data: { items?: LicenseSummary[] }
  try {
    data = await serviceFetch<{ items?: LicenseSummary[] }>(
      `/api/v1/service/licenses?${qs.toString()}`,
      { method: 'GET' }
    )
  } catch (err) {
    if (err instanceof LicenseServerError && err.status === 404) {
      return []
    }
    throw err
  }
  const list = Array.isArray(data?.items) ? data.items : []
  // Guarantee no full key ever leaves this lookup helper
  return list.map((item) => ({
    license_id: String(item.license_id),
    external_ref: item.external_ref ? String(item.external_ref) : undefined,
    product_slug: item.product_slug ? String(item.product_slug) : undefined,
    plan_code: item.plan_code ? String(item.plan_code) : undefined,
    status: String(item.status ?? ''),
    key_last4: String(item.key_last4 ?? ''),
    max_activations: typeof item.max_activations === 'number' ? item.max_activations : undefined,
    seats_used: typeof item.seats_used === 'number' ? item.seats_used : undefined,
    expires_at: item.expires_at ?? null,
    updates_until: item.updates_until ?? null,
    activations: Array.isArray(item.activations)
      ? item.activations.map((a) => ({
          device_name: a.device_name ? String(a.device_name) : undefined,
          platform: a.platform ? String(a.platform) : undefined,
          last_seen_at: a.last_seen_at ? String(a.last_seen_at) : undefined,
        }))
      : [],
  }))
}
