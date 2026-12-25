import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'

const ROUTES = ['/', '/products/stockbill', '/products/planning-bord', '/account', '/pay']

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      server.close(() => resolve(port))
    })
  })
}

async function waitForUrl(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs
  let lastError
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok || res.status < 500) {
        return res
      }
      lastError = new Error(`Unexpected HTTP ${res.status} for ${url}`)
    } catch (err) {
      lastError = err
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw lastError ?? new Error(`Timed out waiting for ${url}`)
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
  ].filter(Boolean)

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate
    }
  }
  return null
}

function extractCspNonce(cspHeader) {
  if (!cspHeader) return null
  const directives = {}
  for (const part of cspHeader.split(';')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const spaceIdx = trimmed.indexOf(' ')
    const name = (spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx)).toLowerCase()
    const value = spaceIdx === -1 ? '' : trimmed.slice(spaceIdx + 1).trim()
    directives[name] = value
  }
  const scriptSrc = directives['script-src'] || ''
  if (!scriptSrc) return null
  const nonceMatch = scriptSrc.match(/'nonce-([^']+)'/i)
  return {
    directive: scriptSrc,
    directives,
    nonce: nonceMatch ? nonceMatch[1] : null,
    hasUnsafeInline: /'unsafe-inline'/i.test(scriptSrc),
  }
}

function validatePaddleCsp(cspInfo) {
  const errors = []
  if (!cspInfo) return ['Missing CSP header']
  const d = cspInfo.directives
  if (!d['script-src']?.includes('https://cdn.paddle.com')) {
    errors.push('CSP script-src missing https://cdn.paddle.com')
  }
  if (d['script-src']?.includes("'unsafe-inline'")) {
    errors.push("CSP script-src must not contain 'unsafe-inline'")
  }
  for (const src of [
    'https://buy.paddle.com',
    'https://sandbox-buy.paddle.com',
    'https://checkout.paddle.com',
  ]) {
    if (!d['frame-src']?.includes(src)) {
      errors.push(`CSP frame-src missing ${src}`)
    }
  }
  for (const src of [
    'https://checkout-service.paddle.com',
    'https://sandbox-checkout-service.paddle.com',
    'https://cdn.paddle.com',
  ]) {
    if (!d['connect-src']?.includes(src)) {
      errors.push(`CSP connect-src missing ${src}`)
    }
  }
  if (d['style-src']?.includes('paddle.com')) {
    errors.push('CSP style-src should not include paddle.com unless required')
  }
  if (d['img-src']?.includes('paddle.com')) {
    errors.push('CSP img-src should not include paddle.com unless required')
  }
  if (d['frame-ancestors'] !== "'none'") {
    errors.push(`CSP frame-ancestors must be 'none', got ${d['frame-ancestors'] || 'missing'}`)
  }
  return errors
}

async function startNextServer(port) {
  const nextBin = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next')
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    SUPABASE_URL: process.env.SUPABASE_URL || 'http://127.0.0.1:54321',
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || 'csp-check-placeholder',
    AUTH_SECRET: process.env.AUTH_SECRET || 'csp-check-secret-placeholder-1234567890',
  }

  let output = ''
  const child = spawn(process.execPath, [nextBin, 'start', '-p', String(port), '-H', '127.0.0.1'], {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.on('data', (chunk) => {
    output += chunk.toString()
  })
  child.stderr.on('data', (chunk) => {
    output += chunk.toString()
  })

  try {
    await waitForUrl(`http://127.0.0.1:${port}/`, 25000)
  } catch (err) {
    child.kill('SIGTERM')
    throw new Error(`Next.js production server failed to start:\n${output}\n${err.message}`)
  }

  return child
}

async function stopChild(child) {
  if (!child || child.exitCode !== null) return
  child.kill('SIGTERM')
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (child.exitCode === null) child.kill('SIGKILL')
      resolve()
    }, 5000)
    child.once('exit', () => {
      clearTimeout(timer)
      resolve()
    })
  })
}

async function runWithPlaywright(baseUrl) {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({ headless: true })
  const failures = []

  try {
    const context = await browser.newContext()
    for (const route of ROUTES) {
      const page = await context.newPage()
      const errors = []
      const violations = []

      await page.addInitScript(() => {
        window.__cspViolations = []
        document.addEventListener('securitypolicyviolation', (event) => {
          window.__cspViolations.push({
            directive: event.violatedDirective,
            effectiveDirective: event.effectiveDirective,
            blockedURI: event.blockedURI,
            sourceFile: event.sourceFile,
            lineNumber: event.lineNumber,
          })
        })
      })

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.push(`console.error: ${msg.text()}`)
        }
      })
      page.on('pageerror', (err) => {
        errors.push(`pageerror: ${err.message}`)
      })

      const url = `${baseUrl}${route}`
      const res = await page.goto(url, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)

      if (!res || res.status() !== 200) {
        errors.push(`HTTP status ${res?.status() ?? 'unknown'}`)
      }

      const cspInfo = extractCspNonce(res?.headers()['content-security-policy'])
      if (!cspInfo || !cspInfo.nonce) {
        errors.push('Missing CSP script-src nonce header')
      } else {
        errors.push(...validatePaddleCsp(cspInfo))
      }

      const scriptCheck = await page.evaluate((expectedNonce) => {
        const inlineScripts = Array.from(document.querySelectorAll('script:not([src])'))
        const missingNonce = inlineScripts
          .filter((el) => {
            const actual = el.nonce || el.getAttribute('nonce') || ''
            return !actual || (expectedNonce && actual !== expectedNonce)
          })
          .map((el) => ({
            type: el.type || 'text/javascript',
            preview: (el.textContent || '').slice(0, 80),
            actualNonce: el.nonce || el.getAttribute('nonce') || '',
          }))
        return {
          totalInline: inlineScripts.length,
          missingNonce,
          violations: window.__cspViolations || [],
        }
      }, cspInfo?.nonce ?? null)

      for (const v of scriptCheck.violations) {
        violations.push(
          `CSP violation: ${v.effectiveDirective || v.directive} blocked ${v.blockedURI || 'inline'} (${v.sourceFile || 'document'}:${v.lineNumber || 0})`
        )
      }
      for (const s of scriptCheck.missingNonce) {
        errors.push(`Inline <script type="${s.type}"> missing matching nonce: ${s.preview}`)
      }

      if (errors.length > 0 || violations.length > 0) {
        failures.push({ route, errors, violations })
      } else {
        console.log(
          `PASS ${route} (inline scripts: ${scriptCheck.totalInline}, CSP violations: 0, console errors: 0)`
        )
      }

      await page.close()
    }
  } finally {
    await browser.close()
  }

  return failures
}

class CdpSession {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl)
    this.nextId = 1
    this.pending = new Map()
    this.listeners = new Map()
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data))
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)))
        else resolve(msg.result)
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) {
          fn(msg.params || {})
        }
      }
    })
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, [])
    this.listeners.get(method).push(fn)
  }

  off(method, fn) {
    const list = this.listeners.get(method)
    if (!list) return
    this.listeners.set(
      method,
      list.filter((item) => item !== fn)
    )
  }

  async send(method, params = {}) {
    await this.ready
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  close() {
    if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
      this.ws.close()
    }
  }
}

async function runWithCdp(baseUrl, chromePath) {
  const cdpPort = await getFreePort()
  const userDataDir = mkdtempSync(path.join(os.tmpdir(), 'modullex-csp-'))
  const chrome = spawn(
    chromePath,
    [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      `--user-data-dir=${userDataDir}`,
      `--remote-debugging-port=${cdpPort}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  )

  let chromeStderr = ''
  chrome.stderr.on('data', (chunk) => {
    chromeStderr += chunk.toString()
  })

  const failures = []
  try {
    const targetsRes = await waitForUrl(`http://127.0.0.1:${cdpPort}/json/list`, 15000).catch(
      (err) => {
        throw new Error(`Headless Chrome failed to start:\n${chromeStderr}\n${err.message}`)
      }
    )
    const targets = await targetsRes.json()
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0]
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Could not find CDP page target WebSocket URL')
    }

    const cdp = new CdpSession(pageTarget.webSocketDebuggerUrl)
    try {
      await cdp.send('Page.enable')
      await cdp.send('Runtime.enable')
      await cdp.send('Log.enable')
      await cdp.send('Network.enable')
      await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `
          window.__cspViolations = [];
          document.addEventListener('securitypolicyviolation', (event) => {
            window.__cspViolations.push({
              directive: event.violatedDirective,
              effectiveDirective: event.effectiveDirective,
              blockedURI: event.blockedURI,
              sourceFile: event.sourceFile,
              lineNumber: event.lineNumber,
            });
          });
        `,
      })

      for (const route of ROUTES) {
        const url = `${baseUrl}${route}`
        const errors = []
        const violations = []
        let mainStatus = null
        let cspHeader = null

        const onResponse = (params) => {
          if (params.type === 'Document' && params.response?.url?.startsWith(url)) {
            mainStatus = params.response.status
            const headers = params.response.headers || {}
            for (const [k, v] of Object.entries(headers)) {
              if (k.toLowerCase() === 'content-security-policy') {
                cspHeader = v
              }
            }
          }
        }
        const onConsole = (params) => {
          if (params.type === 'error') {
            const text = (params.args || [])
              .map((arg) => arg.value ?? arg.description ?? '')
              .join(' ')
            errors.push(`console.error: ${text}`)
          }
        }
        const onLog = (params) => {
          if (params.entry?.level === 'error') {
            errors.push(
              `log.error (${params.entry.source}): ${params.entry.text}${params.entry.url ? ` [${params.entry.url}]` : ''}`
            )
          }
        }
        const onException = (params) => {
          errors.push(
            `pageerror: ${params.exceptionDetails?.text || 'Unhandled exception'}`
          )
        }

        cdp.on('Network.responseReceived', onResponse)
        cdp.on('Runtime.consoleAPICalled', onConsole)
        cdp.on('Log.entryAdded', onLog)
        cdp.on('Runtime.exceptionThrown', onException)

        let loadResolve
        const loadPromise = new Promise((resolve) => {
          loadResolve = resolve
        })
        const onLoad = () => loadResolve()
        cdp.on('Page.loadEventFired', onLoad)

        await cdp.send('Page.navigate', { url })
        await Promise.race([
          loadPromise,
          new Promise((resolve) => setTimeout(resolve, 10000)),
        ])
        await new Promise((resolve) => setTimeout(resolve, 1000))

        cdp.off('Page.loadEventFired', onLoad)
        cdp.off('Network.responseReceived', onResponse)
        cdp.off('Runtime.consoleAPICalled', onConsole)
        cdp.off('Log.entryAdded', onLog)
        cdp.off('Runtime.exceptionThrown', onException)

        if (mainStatus !== 200) {
          errors.push(`HTTP status ${mainStatus ?? 'unknown'}`)
        }

        const cspInfo = extractCspNonce(cspHeader)
        if (!cspInfo || !cspInfo.nonce) {
          errors.push('Missing CSP script-src nonce header')
        } else {
          errors.push(...validatePaddleCsp(cspInfo))
        }

        const evalRes = await cdp.send('Runtime.evaluate', {
          expression: `(() => {
            const expectedNonce = ${JSON.stringify(cspInfo?.nonce ?? null)};
            const inlineScripts = Array.from(document.querySelectorAll('script:not([src])'));
            const missingNonce = inlineScripts
              .filter((el) => {
                const actual = el.nonce || el.getAttribute('nonce') || '';
                return !actual || (expectedNonce && actual !== expectedNonce);
              })
              .map((el) => ({
                type: el.type || 'text/javascript',
                preview: (el.textContent || '').slice(0, 80),
                actualNonce: el.nonce || el.getAttribute('nonce') || '',
              }));
            return {
              totalInline: inlineScripts.length,
              missingNonce,
              violations: window.__cspViolations || [],
            };
          })()`,
          returnByValue: true,
        })

        const scriptCheck = evalRes.result?.value || {
          totalInline: 0,
          missingNonce: [],
          violations: [],
        }

        for (const v of scriptCheck.violations) {
          violations.push(
            `CSP violation: ${v.effectiveDirective || v.directive} blocked ${v.blockedURI || 'inline'} (${v.sourceFile || 'document'}:${v.lineNumber || 0})`
          )
        }
        for (const s of scriptCheck.missingNonce) {
          errors.push(`Inline <script type="${s.type}"> missing matching nonce: ${s.preview}`)
        }

        if (errors.length > 0 || violations.length > 0) {
          failures.push({ route, errors, violations })
        } else {
          console.log(
            `PASS ${route} (inline scripts: ${scriptCheck.totalInline}, CSP violations: 0, console errors: 0)`
          )
        }
      }
    } finally {
      cdp.close()
    }
  } finally {
    await stopChild(chrome)
    rmSync(userDataDir, { recursive: true, force: true })
  }

  return failures
}

async function main() {
  const port = Number(process.env.CSP_CHECK_PORT || (await getFreePort()))
  const baseUrl = `http://127.0.0.1:${port}`
  const server = await startNextServer(port)

  try {
    let failures
    try {
      await import('playwright')
      failures = await runWithPlaywright(baseUrl)
    } catch {
      const chromePath = findChromeBinary()
      if (!chromePath) {
        throw new Error(
          'No headless browser found. Install playwright or set CHROME_PATH to a Chromium binary.'
        )
      }
      failures = await runWithCdp(baseUrl, chromePath)
    }

    if (failures.length > 0) {
      for (const failure of failures) {
        console.error(`FAIL ${failure.route}`)
        for (const v of failure.violations) console.error(`  - ${v}`)
        for (const e of failure.errors) console.error(`  - ${e}`)
      }
      process.exitCode = 1
    } else {
      console.log(`All ${ROUTES.length} routes passed CSP and console-error checks.`)
    }
  } finally {
    await stopChild(server)
  }
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
