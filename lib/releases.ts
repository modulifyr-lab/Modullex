// ─────────────────────────────────────────────
// Modullex — GitHub Releases Server-Side Client
// Reads releases from private/public GitHub repositories using GITHUB_RELEASES_TOKEN.
// Never exposes GitHub URLs or the token to clients.
// All downloads go through /api/downloads/... and auto-updates through /api/updates/...
// ─────────────────────────────────────────────

import {
  getGitHubReleaseRepo,
  getGitHubReleasesToken,
  getMinReleaseVersion,
} from './config'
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
  tagName: string
  releasedAt?: string
  notes?: string
  artifacts: ReleaseArtifact[]
}

export interface ReleasesManifest {
  products: Record<string, ProductReleaseInfo | undefined>
  releases: Record<string, ProductReleaseInfo[] | undefined>
}

interface GitHubReleaseAsset {
  id: number
  name: string
  size?: number
  digest?: string | null
  state?: string
}

interface GitHubRelease {
  tag_name?: string
  name?: string | null
  body?: string | null
  draft?: boolean
  prerelease?: boolean
  published_at?: string | null
  created_at?: string | null
  assets?: GitHubReleaseAsset[]
}

interface CachedAssetEntry {
  id: number
  name: string
  sizeBytes?: number
  sizeLabel?: string
  sha256?: string
}

interface CachedReleaseEntry {
  productSlug: ProductSlug
  version: string
  tagName: string
  releasedAt?: string
  publishedAtMs: number
  installerAssets: CachedAssetEntry[]
  updateAssets: CachedAssetEntry[]
}

interface ProductCacheEntry {
  fetchedAt: number
  releases: CachedReleaseEntry[]
}

const CACHE_TTL_MS = 5 * 60 * 1000
const MAX_RELEASES_PER_PRODUCT = 5
const FETCH_TIMEOUT_MS = 8_000

const INSTALLER_EXTENSIONS = [
  '.exe',
  '.msi',
  '.dmg',
  '.pkg',
  '.appimage',
  '.deb',
  '.rpm',
  '.zip',
]

const UPDATE_YML_PATTERN = /^latest(?:-[A-Za-z0-9_.-]+)?\.yml$/i
const SAFE_FILE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._+-]*$/
const SAFE_TAG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._+-]*$/
const PRODUCT_SLUGS: ProductSlug[] = ['stockbill', 'planning-bord']

const releaseCache = new Map<ProductSlug, ProductCacheEntry>()

export function __resetReleasesCacheForTesting(): void {
  releaseCache.clear()
}

export function normalizeProductParam(raw: string): ProductSlug | null {
  const value = raw.trim().toLowerCase()
  if (value === 'stockbill') return 'stockbill'
  if (value === 'planning-bord') return 'planning-bord'
  return null
}

export function isSafeAssetFileName(name: string): boolean {
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..') || name.includes('%')) {
    return false
  }
  return SAFE_FILE_NAME_PATTERN.test(name)
}

export function isSafeReleaseTag(tag: string): boolean {
  if (!tag || tag.includes('/') || tag.includes('\\') || tag.includes('..') || tag.includes('%')) {
    return false
  }
  return SAFE_TAG_PATTERN.test(tag)
}

export function isAllowedInstallerFile(name: string): boolean {
  if (!isSafeAssetFileName(name)) return false
  const lower = name.toLowerCase()
  return INSTALLER_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

export function isAllowedUpdateFile(name: string): boolean {
  if (!isSafeAssetFileName(name)) return false
  const lower = name.toLowerCase()
  if (UPDATE_YML_PATTERN.test(name)) return true
  if (lower.endsWith('.blockmap')) return true
  return INSTALLER_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

interface ParsedSemver {
  parts: number[]
}

function parseVersion(raw: string): ParsedSemver | null {
  const cleaned = raw.trim().replace(/^v/i, '').split('+')[0]?.trim() ?? ''
  if (!cleaned) return null
  // Extract leading numeric dot-separated core (e.g., 1.2.3)
  const match = cleaned.match(/^(\d+(?:\.\d+)*)(?:-[0-9A-Za-z.-]+)?$/)
  if (!match) return null
  const parts = match[1].split('.').map((n) => Number.parseInt(n, 10))
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null
  return { parts }
}

export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a)
  const pb = parseVersion(b)
  if (!pa && !pb) return 0
  if (!pa) return -1
  if (!pb) return 1
  const len = Math.max(pa.parts.length, pb.parts.length)
  for (let i = 0; i < len; i++) {
    const va = pa.parts[i] ?? 0
    const vb = pb.parts[i] ?? 0
    if (va !== vb) return va - vb
  }
  return 0
}

export function isVersionAtLeast(version: string, minVersion: string): boolean {
  const minParsed = parseVersion(minVersion)
  if (!minParsed) return true
  const verParsed = parseVersion(version)
  if (!verParsed) return false
  return compareVersions(version, minVersion) >= 0
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  const kb = bytes / 1024
  return `${Math.max(1, Math.round(kb))} KB`
}

function isMacZipFile(fileName: string, releaseHasDmg: boolean): boolean {
  const lower = fileName.toLowerCase()
  if (!lower.endsWith('.zip')) return false
  if (
    lower.includes('win') ||
    lower.includes('windows') ||
    lower.includes('win32') ||
    lower.includes('ia32') ||
    lower.includes('portable')
  ) {
    return false
  }
  if (
    lower.includes('mac') ||
    lower.includes('darwin') ||
    lower.includes('osx') ||
    lower.includes('arm64') ||
    lower.includes('aarch64')
  ) {
    return true
  }
  return releaseHasDmg
}

function isMacFile(fileName: string, releaseHasDmg: boolean): boolean {
  const lower = fileName.toLowerCase()
  return lower.endsWith('.dmg') || lower.endsWith('.pkg') || isMacZipFile(fileName, releaseHasDmg)
}

function inferOsLabel(fileName: string, releaseHasDmg: boolean): string {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.msi')) return 'Windows installer (recommended)'
  if (lower.endsWith('.exe')) {
    return lower.includes('portable')
      ? 'Windows portable (no install)'
      : 'Windows installer (recommended)'
  }
  if (isMacFile(fileName, releaseHasDmg)) {
    if (lower.includes('arm64') || lower.includes('aarch64')) {
      return 'macOS (Apple Silicon)'
    }
    return 'macOS'
  }
  if (lower.endsWith('.appimage') || lower.endsWith('.deb') || lower.endsWith('.rpm')) return 'Linux'
  if (lower.endsWith('.zip')) {
    if (lower.includes('linux')) return 'Linux'
    if (lower.includes('portable')) return 'Windows portable (no install)'
    return 'Windows'
  }
  return 'Desktop'
}

function inferArchLabel(fileName: string, osLabel: string): string | undefined {
  if (osLabel === 'macOS (Apple Silicon)') return undefined
  const lower = fileName.toLowerCase()
  if (lower.includes('arm64') || lower.includes('aarch64')) return 'arm64'
  if (lower.includes('x86_64') || lower.includes('amd64') || lower.includes('x64')) return 'x64'
  if (lower.includes('ia32') || lower.includes('x86') || lower.includes('win32')) return 'x86'
  return undefined
}

function artifactSortRank(osLabel: string): number {
  if (osLabel === 'Windows installer (recommended)') return 0
  if (osLabel === 'Windows portable (no install)') return 1
  if (osLabel === 'Windows') return 2
  if (osLabel === 'macOS (Apple Silicon)') return 3
  if (osLabel === 'macOS') return 4
  if (osLabel === 'Linux') return 5
  return 6
}

function extractSha256(digest?: string | null): string | undefined {
  if (!digest || typeof digest !== 'string') return undefined
  const trimmed = digest.trim()
  const match = trimmed.match(/^sha256:([a-fA-F0-9]{64})$/)
  return match ? match[1].toLowerCase() : undefined
}

function toCachedAsset(asset: GitHubReleaseAsset): CachedAssetEntry | null {
  if (typeof asset.id !== 'number' || !Number.isFinite(asset.id) || asset.id <= 0) return null
  const name = typeof asset.name === 'string' ? asset.name.trim() : ''
  if (!isSafeAssetFileName(name)) return null
  if (asset.state && asset.state !== 'uploaded') return null

  const sizeBytes =
    typeof asset.size === 'number' && Number.isFinite(asset.size) && asset.size > 0
      ? asset.size
      : undefined

  return {
    id: asset.id,
    name,
    sizeBytes,
    sizeLabel: sizeBytes ? formatBytes(sizeBytes) : undefined,
    sha256: extractSha256(asset.digest),
  }
}

export function normalizeGitHubReleases(
  productSlug: ProductSlug,
  rawReleases: unknown,
  minVersion: string
): CachedReleaseEntry[] {
  if (!Array.isArray(rawReleases)) return []

  const filtered: CachedReleaseEntry[] = []

  for (const item of rawReleases) {
    if (!item || typeof item !== 'object') continue
    const rel = item as GitHubRelease
    if (rel.draft === true || rel.prerelease === true) continue

    const tagName = typeof rel.tag_name === 'string' ? rel.tag_name.trim() : ''
    if (!isSafeReleaseTag(tagName)) continue
    if (minVersion && !isVersionAtLeast(tagName, minVersion)) continue

    const rawAssets = Array.isArray(rel.assets) ? rel.assets : []
    const parsedAssets: CachedAssetEntry[] = []

    for (const rawAsset of rawAssets) {
      if (!rawAsset || typeof rawAsset !== 'object') continue
      const parsed = toCachedAsset(rawAsset as GitHubReleaseAsset)
      if (parsed) parsedAssets.push(parsed)
    }

    const releaseHasDmg = parsedAssets.some((a) => a.name.toLowerCase().endsWith('.dmg'))
    const installerAssets: CachedAssetEntry[] = []
    const updateAssets: CachedAssetEntry[] = []

    for (const parsed of parsedAssets) {
      if (isAllowedUpdateFile(parsed.name)) {
        updateAssets.push(parsed)
      }
      if (isAllowedInstallerFile(parsed.name)) {
        // Hide macOS .zip from public download buttons when a .dmg is present;
        // it remains in updateAssets for the macOS auto-updater.
        if (releaseHasDmg && isMacZipFile(parsed.name, releaseHasDmg)) {
          continue
        }
        installerAssets.push(parsed)
      }
    }

    if (installerAssets.length === 0) continue

    const dateStr =
      (typeof rel.published_at === 'string' && rel.published_at.trim()) ||
      (typeof rel.created_at === 'string' && rel.created_at.trim()) ||
      ''
    const publishedAtMs = dateStr ? Date.parse(dateStr) : 0
    const releasedAt = dateStr ? dateStr.slice(0, 10) : undefined

    filtered.push({
      productSlug,
      version: tagName,
      tagName,
      releasedAt,
      publishedAtMs: Number.isFinite(publishedAtMs) ? publishedAtMs : 0,
      installerAssets,
      updateAssets,
    })
  }

  filtered.sort((a, b) => {
    if (b.publishedAtMs !== a.publishedAtMs) return b.publishedAtMs - a.publishedAtMs
    return compareVersions(b.version, a.version)
  })

  return filtered.slice(0, MAX_RELEASES_PER_PRODUCT)
}

function toPublicReleaseInfo(entry: CachedReleaseEntry): ProductReleaseInfo {
  const releaseHasDmg = entry.installerAssets.some((a) => a.name.toLowerCase().endsWith('.dmg'))
  const artifacts: ReleaseArtifact[] = entry.installerAssets.map((asset) => {
    const os = inferOsLabel(asset.name, releaseHasDmg)
    return {
      os,
      arch: inferArchLabel(asset.name, os),
      fileName: asset.name,
      url: `/api/downloads/${encodeURIComponent(entry.productSlug)}/${encodeURIComponent(entry.tagName)}/${encodeURIComponent(asset.name)}`,
      sizeBytes: asset.sizeBytes,
      sizeLabel: asset.sizeLabel,
      sha256: asset.sha256,
    }
  })

  artifacts.sort((a, b) => {
    const rankDiff = artifactSortRank(a.os) - artifactSortRank(b.os)
    if (rankDiff !== 0) return rankDiff
    return a.fileName.localeCompare(b.fileName)
  })

  return {
    productSlug: entry.productSlug,
    version: entry.version,
    tagName: entry.tagName,
    releasedAt: entry.releasedAt,
    artifacts,
  }
}

async function fetchProductReleasesInternal(productSlug: ProductSlug): Promise<CachedReleaseEntry[]> {
  const token = getGitHubReleasesToken()
  const repo = getGitHubReleaseRepo(productSlug)
  if (!token || !repo) return []

  const now = Date.now()
  const cached = releaseCache.get(productSlug)
  if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.releases
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/releases?per_page=30`,
      {
        method: 'GET',
        signal: controller.signal,
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'modullex-storefront',
        },
      }
    )

    if (!res.ok) {
      return []
    }

    const json: unknown = await res.json()
    const releases = normalizeGitHubReleases(
      productSlug,
      json,
      getMinReleaseVersion(productSlug)
    )
    releaseCache.set(productSlug, { fetchedAt: now, releases })
    return releases
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchReleasesManifest(): Promise<ReleasesManifest> {
  const products: Record<string, ProductReleaseInfo | undefined> = {}
  const releases: Record<string, ProductReleaseInfo[] | undefined> = {}

  const entries = await Promise.all(
    PRODUCT_SLUGS.map(async (slug) => ({
      slug,
      list: await fetchProductReleasesInternal(slug),
    }))
  )

  for (const { slug, list } of entries) {
    if (list.length > 0) {
      const publicList = list.map(toPublicReleaseInfo)
      releases[slug] = publicList
      products[slug] = publicList[0]
    }
  }

  return { products, releases }
}

export async function fetchProductReleases(slug: ProductSlug): Promise<ProductReleaseInfo[]> {
  const list = await fetchProductReleasesInternal(slug)
  return list.map(toPublicReleaseInfo)
}

export async function fetchProductRelease(slug: ProductSlug): Promise<ProductReleaseInfo | null> {
  const list = await fetchProductReleases(slug)
  return list[0] ?? null
}

export type AssetRedirectResult =
  | { ok: true; location: string }
  | { ok: false; status: 404 | 502 | 503; error: string }

function isAllowedGitHubRedirectUrl(value: string, token: string): boolean {
  if (!value || (token && value.includes(token))) return false
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    return host.endsWith('.githubusercontent.com')
  } catch {
    return false
  }
}

async function resolveAssetRedirectById(
  repo: string,
  token: string,
  assetId: number
): Promise<AssetRedirectResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/releases/assets/${assetId}`,
      {
        method: 'GET',
        redirect: 'manual',
        cache: 'no-store',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/octet-stream',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'modullex-storefront',
        },
      }
    )

    if (res.status >= 300 && res.status < 400) {
      const location = (res.headers.get('location') ?? '').trim()
      if (!isAllowedGitHubRedirectUrl(location, token)) {
        return { ok: false, status: 502, error: 'Invalid download redirect received.' }
      }
      return { ok: true, location }
    }

    if (res.status === 404) {
      return { ok: false, status: 404, error: 'Release file not found.' }
    }

    return { ok: false, status: 502, error: 'Could not retrieve download link.' }
  } catch {
    return { ok: false, status: 502, error: 'Could not reach download service.' }
  } finally {
    clearTimeout(timer)
  }
}

export async function resolveInstallerDownloadRedirect(params: {
  productSlug: ProductSlug
  tagName: string
  fileName: string
}): Promise<AssetRedirectResult> {
  const token = getGitHubReleasesToken()
  const repo = getGitHubReleaseRepo(params.productSlug)
  if (!token || !repo) {
    return { ok: false, status: 503, error: 'Downloads are not configured yet.' }
  }

  if (!isSafeReleaseTag(params.tagName) || !isAllowedInstallerFile(params.fileName)) {
    return { ok: false, status: 404, error: 'Release file not found.' }
  }

  const releases = await fetchProductReleasesInternal(params.productSlug)
  const release = releases.find((r) => r.tagName === params.tagName)
  const asset = release?.installerAssets.find((a) => a.name === params.fileName)
  if (!asset) {
    return { ok: false, status: 404, error: 'Release file not found.' }
  }

  return resolveAssetRedirectById(repo, token, asset.id)
}

export async function resolveUpdateAssetRedirect(params: {
  productSlug: ProductSlug
  fileName: string
}): Promise<AssetRedirectResult> {
  const token = getGitHubReleasesToken()
  const repo = getGitHubReleaseRepo(params.productSlug)
  if (!token || !repo) {
    return { ok: false, status: 503, error: 'Updates are not configured yet.' }
  }

  if (!isAllowedUpdateFile(params.fileName)) {
    return { ok: false, status: 404, error: 'Update file not found.' }
  }

  const releases = await fetchProductReleasesInternal(params.productSlug)
  const newest = releases[0]
  const asset = newest?.updateAssets.find((a) => a.name === params.fileName)
  if (!asset) {
    return { ok: false, status: 404, error: 'Update file not found.' }
  }

  return resolveAssetRedirectById(repo, token, asset.id)
}
