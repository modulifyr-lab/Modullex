import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as releasesGet } from '@/app/api/releases/route'
import { GET as downloadGet } from '@/app/api/downloads/[product]/[tag]/[file]/route'
import { GET as updateGet } from '@/app/api/updates/[product]/[file]/route'
import { ChecksumToggle } from '@/components/ProductDetailClient'
import {
  __resetReleasesCacheForTesting,
  compareVersions,
  isAllowedInstallerFile,
  isAllowedUpdateFile,
  isVersionAtLeast,
} from '@/lib/releases'

const TEST_TOKEN = 'ghp_super_secret_releases_token_12345'
const TEMP_SIGNED_URL =
  'https://objects.githubusercontent.com/github-production-release-asset/12345/signed?sig=abc'

function makeRelease(
  tag: string,
  publishedAt: string,
  opts: {
    draft?: boolean
    prerelease?: boolean
    idBase?: number
    includeYml?: boolean
    includeBlockmap?: boolean
    includeExtraNonInstaller?: boolean
  } = {}
) {
  const idBase = opts.idBase ?? 100
  const assets = [
    {
      id: idBase,
      name: `StockBill-Setup-${tag.replace(/^v/, '')}.exe`,
      size: 52_428_800,
      digest: `sha256:${'a'.repeat(64)}`,
      state: 'uploaded',
    },
  ]
  if (opts.includeYml) {
    assets.push({
      id: idBase + 1,
      name: 'latest.yml',
      size: 512,
      digest: '',
      state: 'uploaded',
    })
  }
  if (opts.includeBlockmap) {
    assets.push({
      id: idBase + 2,
      name: `StockBill-Setup-${tag.replace(/^v/, '')}.exe.blockmap`,
      size: 40_960,
      digest: '',
      state: 'uploaded',
    })
  }
  if (opts.includeExtraNonInstaller) {
    assets.push({
      id: idBase + 3,
      name: 'checksums.txt',
      size: 256,
      digest: '',
      state: 'uploaded',
    })
  }

  return {
    tag_name: tag,
    draft: Boolean(opts.draft),
    prerelease: Boolean(opts.prerelease),
    published_at: publishedAt,
    assets,
  }
}

describe('GitHub Releases downloads & auto-update routes', () => {
  let originalEnv: NodeJS.ProcessEnv
  let fetchCalls: Array<{
    url: string
    method: string
    auth: string | null
    accept: string | null
    redirect: RequestRedirect | undefined
  }>

  beforeEach(() => {
    originalEnv = { ...process.env }
    __resetReleasesCacheForTesting()
    fetchCalls = []
    process.env.GITHUB_RELEASES_TOKEN = TEST_TOKEN
    process.env.GITHUB_REPO_STOCKBILL = 'modulifyr-lab/StockBill'
    process.env.GITHUB_REPO_PLANNING_BORD = 'modulifyr-lab/The-Planning-Bord'
    process.env.MIN_VERSION_STOCKBILL = '1.2.0'
    process.env.MIN_VERSION_PLANNING_BORD = '2.0.0'
  })

  afterEach(() => {
    __resetReleasesCacheForTesting()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    process.env = originalEnv
  })

  it('1. Filters drafts, pre-releases, below-min versions, keeps newest 5 newest-first, and hides token/GitHub URLs', async () => {
    const stockbillReleases = [
      makeRelease('v1.1.0', '2026-12-01T00:00:00Z', { idBase: 10 }), // below min 1.2.0
      makeRelease('v1.2.0', '2026-12-02T00:00:00Z', { idBase: 20 }), // 6th newest valid -> dropped
      makeRelease('v1.3.0', '2026-12-03T00:00:00Z', { idBase: 30 }),
      makeRelease('v1.4.0-beta.1', '2026-12-09T00:00:00Z', { idBase: 40, prerelease: true }), // prerelease
      makeRelease('v1.4.0', '2026-12-04T00:00:00Z', { idBase: 50 }),
      makeRelease('v1.5.0', '2026-12-05T00:00:00Z', { idBase: 60 }),
      makeRelease('v1.6.0', '2026-12-10T00:00:00Z', { idBase: 70, draft: true }), // draft
      makeRelease('v1.5.1', '2026-12-06T00:00:00Z', { idBase: 80 }),
      makeRelease('v1.6.1', '2026-12-07T00:00:00Z', {
        idBase: 90,
        includeYml: true,
        includeBlockmap: true,
        includeExtraNonInstaller: true,
      }),
    ]

    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      const headers = new Headers(init?.headers)
      fetchCalls.push({
        url,
        method: init?.method ?? 'GET',
        auth: headers.get('authorization'),
        accept: headers.get('accept'),
        redirect: init?.redirect,
      })

      if (url === 'https://api.github.com/repos/modulifyr-lab/StockBill/releases?per_page=30') {
        return new Response(JSON.stringify(stockbillReleases), { status: 200 })
      }
      if (url === 'https://api.github.com/repos/modulifyr-lab/The-Planning-Bord/releases?per_page=30') {
        return new Response(
          JSON.stringify([
            makeRelease('v1.9.9', '2026-12-08T00:00:00Z', { idBase: 200 }), // below min 2.0.0
          ]),
          { status: 200 }
        )
      }
      return new Response('Not found', { status: 404 })
    })

    const res = await releasesGet()
    expect(res.status).toBe(200)
    const text = await res.text()
    expect(text).not.toContain(TEST_TOKEN)
    expect(text).not.toContain('github.com')
    expect(text).not.toContain('githubusercontent.com')

    const json = JSON.parse(text) as {
      products: Record<string, { version: string; artifacts: Array<{ fileName: string; url: string; sha256?: string }> } | undefined>
      releases: Record<string, Array<{ version: string; artifacts: Array<{ fileName: string; url: string }> }> | undefined>
    }

    expect(json.products['planning-bord']).toBeUndefined()
    expect(json.releases['planning-bord']).toBeUndefined()

    const sbList = json.releases.stockbill ?? []
    expect(sbList.map((r) => r.version)).toEqual(['v1.6.1', 'v1.5.1', 'v1.5.0', 'v1.4.0', 'v1.3.0'])
    expect(json.products.stockbill?.version).toBe('v1.6.1')

    // Only installer assets are listed publicly (no latest.yml, blockmap, or checksums.txt)
    expect(json.products.stockbill?.artifacts.map((a) => a.fileName)).toEqual([
      'StockBill-Setup-1.6.1.exe',
    ])
    expect(json.products.stockbill?.artifacts[0]?.url).toBe(
      '/api/downloads/stockbill/v1.6.1/StockBill-Setup-1.6.1.exe'
    )
    expect(json.products.stockbill?.artifacts[0]?.sha256).toBe('a'.repeat(64))

    // Auth header used on server side
    expect(fetchCalls.every((c) => c.auth === `Bearer ${TEST_TOKEN}`)).toBe(true)
  })

  it('2. Caches GitHub releases for 5 minutes and refreshes after TTL expires', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-25T10:00:00Z'))

    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      const headers = new Headers(init?.headers)
      fetchCalls.push({
        url,
        method: init?.method ?? 'GET',
        auth: headers.get('authorization'),
        accept: headers.get('accept'),
        redirect: init?.redirect,
      })
      return new Response(
        JSON.stringify([makeRelease('v1.3.0', '2026-12-20T00:00:00Z', { idBase: 300 })]),
        { status: 200 }
      )
    })

    await releasesGet()
    expect(fetchCalls.length).toBe(2)

    // 4 minutes later -> served from cache (no extra GitHub calls)
    vi.advanceTimersByTime(4 * 60 * 1000)
    await releasesGet()
    expect(fetchCalls.length).toBe(2)

    // 2 more minutes later (6 total > 5 min TTL) -> refreshes from GitHub
    vi.advanceTimersByTime(2 * 60 * 1000)
    await releasesGet()
    expect(fetchCalls.length).toBe(4)
  })

  it('3. Download route fetches release asset with token (manual redirect) and redirects to GitHub temp URL without exposing token', async () => {
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      const headers = new Headers(init?.headers)
      fetchCalls.push({
        url,
        method: init?.method ?? 'GET',
        auth: headers.get('authorization'),
        accept: headers.get('accept'),
        redirect: init?.redirect,
      })

      if (url.includes('/releases?per_page=30')) {
        return new Response(
          JSON.stringify([
            makeRelease('v1.6.1', '2026-12-20T00:00:00Z', {
              idBase: 90,
              includeYml: true,
              includeBlockmap: true,
              includeExtraNonInstaller: true,
            }),
          ]),
          { status: 200 }
        )
      }
      if (url === 'https://api.github.com/repos/modulifyr-lab/StockBill/releases/assets/90') {
        expect(init?.redirect).toBe('manual')
        expect(headers.get('authorization')).toBe(`Bearer ${TEST_TOKEN}`)
        expect(headers.get('accept')).toBe('application/octet-stream')
        return new Response(null, {
          status: 302,
          headers: { location: TEMP_SIGNED_URL },
        })
      }
      return new Response('Not found', { status: 404 })
    })

    // Valid installer download redirects to GitHub temporary signed link
    const okRes = await downloadGet(
      new NextRequest('http://localhost/api/downloads/stockbill/v1.6.1/StockBill-Setup-1.6.1.exe'),
      {
        params: Promise.resolve({
          product: 'stockbill',
          tag: 'v1.6.1',
          file: 'StockBill-Setup-1.6.1.exe',
        }),
      }
    )
    expect(okRes.status).toBe(302)
    expect(okRes.headers.get('location')).toBe(TEMP_SIGNED_URL)
    expect(okRes.headers.get('location')).not.toContain(TEST_TOKEN)
    expect(okRes.headers.get('cache-control')).toBe('no-store')

    // Disallow latest.yml, blockmap, checksums.txt, traversal, and unknown product/tag
    const blockedCases = [
      { product: 'stockbill', tag: 'v1.6.1', file: 'latest.yml' },
      { product: 'stockbill', tag: 'v1.6.1', file: 'StockBill-Setup-1.6.1.exe.blockmap' },
      { product: 'stockbill', tag: 'v1.6.1', file: 'checksums.txt' },
      { product: 'stockbill', tag: 'v1.6.1', file: '../secret.exe' },
      { product: 'stockbill', tag: 'v9.9.9', file: 'StockBill-Setup-9.9.9.exe' },
      { product: 'unknown', tag: 'v1.6.1', file: 'StockBill-Setup-1.6.1.exe' },
    ]
    for (const c of blockedCases) {
      const res = await downloadGet(
        new NextRequest(`http://localhost/api/downloads/${c.product}/${c.tag}/${c.file}`),
        { params: Promise.resolve(c) }
      )
      expect(res.status).toBe(404)
    }
  })

  it('4. Download route rejects untrusted redirect URLs and returns 503 when unconfigured', async () => {
    delete process.env.GITHUB_RELEASES_TOKEN
    const unconfRes = await downloadGet(
      new NextRequest('http://localhost/api/downloads/stockbill/v1.6.1/StockBill-Setup-1.6.1.exe'),
      {
        params: Promise.resolve({
          product: 'stockbill',
          tag: 'v1.6.1',
          file: 'StockBill-Setup-1.6.1.exe',
        }),
      }
    )
    expect(unconfRes.status).toBe(503)

    // Restore token, test untrusted redirect Location blocked
    process.env.GITHUB_RELEASES_TOKEN = TEST_TOKEN
    __resetReleasesCacheForTesting()
    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/releases?per_page=30')) {
        return new Response(
          JSON.stringify([makeRelease('v1.6.1', '2026-12-20T00:00:00Z', { idBase: 90 })]),
          { status: 200 }
        )
      }
      return new Response(null, {
        status: 302,
        headers: { location: `https://evil.example.com/file.exe?leak=${TEST_TOKEN}` },
      })
    })
    const badRedirectRes = await downloadGet(
      new NextRequest('http://localhost/api/downloads/stockbill/v1.6.1/StockBill-Setup-1.6.1.exe'),
      {
        params: Promise.resolve({
          product: 'stockbill',
          tag: 'v1.6.1',
          file: 'StockBill-Setup-1.6.1.exe',
        }),
      }
    )
    expect(badRedirectRes.status).toBe(502)
    expect(await badRedirectRes.text()).not.toContain(TEST_TOKEN)
  })

  it('5. /api/updates/<product>/<file> serves only newest release latest*.yml, installers, and blockmaps', async () => {
    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/releases?per_page=30')) {
        return new Response(
          JSON.stringify([
            makeRelease('v1.5.0', '2026-12-10T00:00:00Z', {
              idBase: 50,
              includeYml: true,
              includeBlockmap: true,
            }),
            makeRelease('v1.6.1', '2026-12-20T00:00:00Z', {
              idBase: 90,
              includeYml: true,
              includeBlockmap: true,
              includeExtraNonInstaller: true,
            }),
          ]),
          { status: 200 }
        )
      }
      if (url.includes('/releases/assets/')) {
        const assetId = url.split('/').pop()
        return new Response(null, {
          status: 302,
          headers: { location: `${TEMP_SIGNED_URL}&asset=${assetId}` },
        })
      }
      return new Response('Not found', { status: 404 })
    })

    // Newest release latest.yml, installer, and blockmap all succeed
    for (const [file, expectedId] of [
      ['latest.yml', '91'],
      ['StockBill-Setup-1.6.1.exe', '90'],
      ['StockBill-Setup-1.6.1.exe.blockmap', '92'],
    ] as const) {
      const res = await updateGet(
        new NextRequest(`http://localhost/api/updates/stockbill/${file}`),
        { params: Promise.resolve({ product: 'stockbill', file }) }
      )
      expect(res.status).toBe(302)
      expect(res.headers.get('location')).toBe(`${TEMP_SIGNED_URL}&asset=${expectedId}`)
      expect(res.headers.get('location')).not.toContain(TEST_TOKEN)
    }

    // Older release installer & non-update files are rejected
    for (const file of ['StockBill-Setup-1.5.0.exe', 'checksums.txt', '../latest.yml']) {
      const res = await updateGet(
        new NextRequest(`http://localhost/api/updates/stockbill/${file}`),
        { params: Promise.resolve({ product: 'stockbill', file }) }
      )
      expect(res.status).toBe(404)
    }
  })

  it('6. Version & filename validators behave accurately', () => {
    expect(compareVersions('v1.6.1', '1.6.0')).toBeGreaterThan(0)
    expect(compareVersions('1.2', '1.2.0')).toBe(0)
    expect(isVersionAtLeast('v1.2.0', '1.2.0')).toBe(true)
    expect(isVersionAtLeast('1.1.9', '1.2.0')).toBe(false)

    expect(isAllowedInstallerFile('App-Setup-1.0.0.exe')).toBe(true)
    expect(isAllowedInstallerFile('App-1.0.0.AppImage')).toBe(true)
    expect(isAllowedInstallerFile('latest.yml')).toBe(false)
    expect(isAllowedInstallerFile('App.exe.blockmap')).toBe(false)

    expect(isAllowedUpdateFile('latest.yml')).toBe(true)
    expect(isAllowedUpdateFile('latest-mac.yml')).toBe(true)
    expect(isAllowedUpdateFile('App-Setup-1.0.0.exe.blockmap')).toBe(true)
    expect(isAllowedUpdateFile('App-Setup-1.0.0.exe')).toBe(true)
    expect(isAllowedUpdateFile('notes.txt')).toBe(false)
  })

  it('7. Labels Windows/macOS downloads properly, hides macOS .zip when .dmg exists, keeps .zip for auto-updater, and hides SHA-256 behind toggle', async () => {
    process.env.MIN_VERSION_STOCKBILL = '1.0.0'
    const checksum = 'b'.repeat(64)

    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url === 'https://api.github.com/repos/modulifyr-lab/StockBill/releases?per_page=30') {
        return new Response(
          JSON.stringify([
            {
              tag_name: 'v1.0.0',
              draft: false,
              prerelease: false,
              published_at: '2026-12-25T00:00:00Z',
              // Deliberately scrambled order to verify installer comes first
              assets: [
                { id: 1, name: 'app-1.0.0-arm64.zip', size: 80_000_000, digest: `sha256:${checksum}`, state: 'uploaded' },
                { id: 2, name: 'app-1.0.0-portable.exe', size: 70_000_000, digest: `sha256:${checksum}`, state: 'uploaded' },
                { id: 3, name: 'app-1.0.0-arm64.dmg', size: 85_000_000, digest: `sha256:${checksum}`, state: 'uploaded' },
                { id: 4, name: 'app-Setup-1.0.0.exe', size: 72_000_000, digest: `sha256:${checksum}`, state: 'uploaded' },
              ],
            },
          ]),
          { status: 200 }
        )
      }
      if (url === 'https://api.github.com/repos/modulifyr-lab/The-Planning-Bord/releases?per_page=30') {
        // Release with macOS .zip and NO .dmg should still be labelled macOS (Apple Silicon), never Windows
        return new Response(
          JSON.stringify([
            {
              tag_name: 'v2.0.0',
              draft: false,
              prerelease: false,
              published_at: '2026-12-25T00:00:00Z',
              assets: [
                { id: 10, name: 'app-1.0.0-arm64.zip', size: 80_000_000, state: 'uploaded' },
              ],
            },
          ]),
          { status: 200 }
        )
      }
      if (url === 'https://api.github.com/repos/modulifyr-lab/StockBill/releases/assets/1') {
        return new Response(null, {
          status: 302,
          headers: { location: `${TEMP_SIGNED_URL}&asset=1` },
        })
      }
      return new Response('Not found', { status: 404 })
    })

    const res = await releasesGet()
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      products: Record<
        string,
        { artifacts: Array<{ fileName: string; os: string; arch?: string; sha256?: string }> } | undefined
      >
    }

    // StockBill has .dmg, so app-1.0.0-arm64.zip is hidden from download list and installer comes first
    const sbArtifacts = json.products.stockbill?.artifacts ?? []
    expect(sbArtifacts.map((a) => ({ fileName: a.fileName, os: a.os, arch: a.arch }))).toEqual([
      { fileName: 'app-Setup-1.0.0.exe', os: 'Windows installer (recommended)', arch: undefined },
      { fileName: 'app-1.0.0-portable.exe', os: 'Windows portable (no install)', arch: undefined },
      { fileName: 'app-1.0.0-arm64.dmg', os: 'macOS (Apple Silicon)', arch: undefined },
    ])

    // Without a .dmg, macOS .zip is labelled macOS (Apple Silicon), never Windows
    const pbArtifacts = json.products['planning-bord']?.artifacts ?? []
    expect(pbArtifacts.map((a) => ({ fileName: a.fileName, os: a.os, arch: a.arch }))).toEqual([
      { fileName: 'app-1.0.0-arm64.zip', os: 'macOS (Apple Silicon)', arch: undefined },
    ])

    // macOS .zip is NOT offered via public download route when .dmg exists
    const zipDownloadRes = await downloadGet(
      new NextRequest('http://localhost/api/downloads/stockbill/v1.0.0/app-1.0.0-arm64.zip'),
      {
        params: Promise.resolve({
          product: 'stockbill',
          tag: 'v1.0.0',
          file: 'app-1.0.0-arm64.zip',
        }),
      }
    )
    expect(zipDownloadRes.status).toBe(404)

    // macOS .zip IS still served to the auto-updater
    const zipUpdateRes = await updateGet(
      new NextRequest('http://localhost/api/updates/stockbill/app-1.0.0-arm64.zip'),
      { params: Promise.resolve({ product: 'stockbill', file: 'app-1.0.0-arm64.zip' }) }
    )
    expect(zipUpdateRes.status).toBe(302)
    expect(zipUpdateRes.headers.get('location')).toBe(`${TEMP_SIGNED_URL}&asset=1`)

    // SHA-256 is hidden behind a "Show checksum" toggle by default
    const toggleHtml = renderToStaticMarkup(React.createElement(ChecksumToggle, { sha256: checksum }))
    expect(toggleHtml).toContain('Show checksum')
    expect(toggleHtml).toContain('aria-expanded="false"')
    expect(toggleHtml).not.toContain(checksum)
  })
})
