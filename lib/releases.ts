// ─────────────────────────────────────────────
// Modullex — Releases Manifest Reader
// Reads real release metadata (versions, sizes, SHA-256 checksums, download URLs)
// strictly from releases.json served alongside installers at RELEASES_BASE_URL.
// Never invents versions, checksums, sizes, OSes, or changelogs.
// ─────────────────────────────────────────────

import { getReleasesBaseUrl } from './config'
import type { ProductSlug } from './pricing'

export interface ReleaseArtifact {
  os: string
  arch?: string
  fileName: string
  url: string
  sizeBytes?: number
  sizeLabel?: string
  sha256?: string
  notes?: string
}

export interface ProductReleaseInfo {
  productSlug: ProductSlug
  version: string
  releasedAt?: string
  notes?: string
  artifacts: ReleaseArtifact[]
}

export interface ReleasesManifest {
  products: Record<string, ProductReleaseInfo | undefined>
}

function isSafeHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || (process.env.NODE_ENV !== 'production' && parsed.protocol === 'http:')
  } catch {
    return false
  }
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  const kb = bytes / 1024
  return `${Math.max(1, Math.round(kb))} KB`
}

function sanitizeArtifact(raw: unknown, baseUrl: string): ReleaseArtifact | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const fileName = typeof r.fileName === 'string' ? r.fileName.trim() : ''
  const os = typeof r.os === 'string' ? r.os.trim() : ''
  if (!fileName || !os) return null

  const rawUrl = typeof r.url === 'string' ? r.url.trim() : ''
  const resolvedUrl = rawUrl
    ? rawUrl
    : `${baseUrl}/${encodeURIComponent(fileName)}`
  if (!isSafeHttpsUrl(resolvedUrl)) return null

  // Do not allow GitHub source or release URLs inside storefront manifests
  if (/^https?:\/\/(www\.)?github\.com\//i.test(resolvedUrl)) {
    return null
  }

  const sizeBytes = typeof r.sizeBytes === 'number' && Number.isFinite(r.sizeBytes) && r.sizeBytes > 0
    ? r.sizeBytes
    : undefined
  const sizeLabel =
    typeof r.sizeLabel === 'string' && r.sizeLabel.trim()
      ? r.sizeLabel.trim()
      : sizeBytes
        ? formatBytes(sizeBytes)
        : undefined

  const sha256 =
    typeof r.sha256 === 'string' && /^[a-fA-F0-9]{64}$/.test(r.sha256.trim())
      ? r.sha256.trim().toLowerCase()
      : undefined

  return {
    os,
    arch: typeof r.arch === 'string' && r.arch.trim() ? r.arch.trim() : undefined,
    fileName,
    url: resolvedUrl,
    sizeBytes,
    sizeLabel,
    sha256,
    notes: typeof r.notes === 'string' && r.notes.trim() ? r.notes.trim() : undefined,
  }
}

export function parseReleasesManifest(raw: unknown, baseUrl: string): ReleasesManifest {
  const empty: ReleasesManifest = { products: {} }
  if (!raw || typeof raw !== 'object') return empty
  const obj = raw as Record<string, unknown>
  const sourceProducts =
    obj.products && typeof obj.products === 'object'
      ? (obj.products as Record<string, unknown>)
      : obj

  const result: Record<string, ProductReleaseInfo> = {}

  for (const [key, value] of Object.entries(sourceProducts)) {
    const slug: ProductSlug | null =
      key === 'stockbill'
        ? 'stockbill'
        : key === 'planning-bord' || key === 'the-planning-bord'
          ? 'planning-bord'
          : null
    if (!slug || !value || typeof value !== 'object') continue

    const p = value as Record<string, unknown>
    const version = typeof p.version === 'string' ? p.version.trim() : ''
    if (!version) continue

    const rawArtifacts = Array.isArray(p.artifacts)
      ? p.artifacts
      : Array.isArray(p.downloads)
        ? p.downloads
        : []

    const artifacts = rawArtifacts
      .map((item) => sanitizeArtifact(item, baseUrl))
      .filter((item): item is ReleaseArtifact => item !== null)

    if (artifacts.length === 0) continue

    result[slug] = {
      productSlug: slug,
      version,
      releasedAt: typeof p.releasedAt === 'string' && p.releasedAt.trim() ? p.releasedAt.trim() : undefined,
      notes: typeof p.notes === 'string' && p.notes.trim() ? p.notes.trim() : undefined,
      artifacts,
    }
  }

  return { products: result }
}

export async function fetchReleasesManifest(): Promise<ReleasesManifest> {
  const baseUrl = getReleasesBaseUrl()
  if (!baseUrl) return { products: {} }

  const manifestUrl = `${baseUrl}/releases.json`
  if (!isSafeHttpsUrl(manifestUrl)) return { products: {} }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5000)
    try {
      const res = await fetch(manifestUrl, {
        signal: controller.signal,
        next: { revalidate: 300 },
        headers: { Accept: 'application/json' },
      })
      if (!res.ok) return { products: {} }
      const json: unknown = await res.json()
      return parseReleasesManifest(json, baseUrl)
    } finally {
      clearTimeout(timer)
    }
  } catch {
    return { products: {} }
  }
}

export async function fetchProductRelease(
  slug: ProductSlug
): Promise<ProductReleaseInfo | null> {
  const manifest = await fetchReleasesManifest()
  return manifest.products[slug] ?? null
}
