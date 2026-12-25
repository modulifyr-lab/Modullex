import { spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'

const EXPECTED_MISSING = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'AUTH_SECRET',
  'SMTP_HOST',
  'SMTP_USER',
  'SMTP_PASS',
  'LICENSE_SERVER_BASE_URL',
  'LICENSE_SERVER_SERVICE_KEY',
  'PADDLE_API_KEY',
  'NEXT_PUBLIC_PADDLE_CLIENT_TOKEN',
  'PADDLE_WEBHOOK_SECRET',
]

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
      if (res.status < 500) return res
      lastError = new Error(`Unexpected HTTP ${res.status} for ${url}`)
    } catch (err) {
      lastError = err
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw lastError ?? new Error(`Timed out waiting for ${url}`)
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

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

async function verifyMode(label, extraEnv) {
  const port = await getFreePort()
  const baseUrl = `http://127.0.0.1:${port}`
  const nextBin = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next')

  // Minimal environment with NO database, auth, email, license server, or Paddle settings
  const env = {
    PATH: process.env.PATH || '',
    HOME: process.env.HOME || '',
    ...extraEnv,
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
    await waitForUrl(`${baseUrl}/`, 25000)

    // 1. Marketing pages and /pay must return 200
    for (const route of ['/', '/products/stockbill', '/products/planning-bord', '/terms', '/privacy', '/contact', '/pay']) {
      const res = await fetch(`${baseUrl}${route}`)
      assert(res.status === 200, `[${label}] ${route} expected 200, got ${res.status}`)
      const html = await res.text()
      if (route === '/products/stockbill' || route === '/products/planning-bord') {
        assert(
          html.includes('Orders opening soon'),
          `[${label}] ${route} Buy button should show "Orders opening soon"`
        )
        assert(
          !html.includes('spots remaining'),
          `[${label}] ${route} founding offer counter must be hidden when DB is unconfigured`
        )
      }
      if (route === '/pay') {
        assert(
          html.includes('Checkout is not open yet'),
          `[${label}] /pay should show "Checkout is not open yet" when Paddle token is missing`
        )
      }
    }

    // 2. DB-dependent routes must return 503
    const checkoutRes = await fetch(`${baseUrl}/api/checkout`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    })
    assert(checkoutRes.status === 503, `[${label}] POST /api/checkout expected 503, got ${checkoutRes.status}`)

    const pricingRes = await fetch(`${baseUrl}/api/pricing`)
    assert(pricingRes.status === 503, `[${label}] GET /api/pricing expected 503, got ${pricingRes.status}`)

    // 3. Health endpoint returns exact shape { status: 'degraded', missing: [...] }
    const healthRes = await fetch(`${baseUrl}/api/health`)
    assert(healthRes.status === 200, `[${label}] GET /api/health expected 200, got ${healthRes.status}`)
    const health = await healthRes.json()
    assert(
      JSON.stringify(Object.keys(health).sort()) === JSON.stringify(['missing', 'status']),
      `[${label}] GET /api/health returned unexpected keys: ${Object.keys(health).join(', ')}`
    )
    assert(health.status === 'degraded', `[${label}] GET /api/health expected degraded, got ${health.status}`)
    for (const name of EXPECTED_MISSING) {
      assert(
        Array.isArray(health.missing) && health.missing.includes(name),
        `[${label}] GET /api/health missing expected name ${name}`
      )
    }

    console.log(`PASS [${label}] marketing 200, product Buy disabled, checkout 503, pricing 503, health degraded`)
  } catch (err) {
    throw new Error(`${err.message}\nServer output:\n${output}`)
  } finally {
    await stopChild(child)
  }
}

async function main() {
  await verifyMode('empty-env', {})
  await verifyMode('production-empty-env', { NODE_ENV: 'production' })
  console.log('Degraded-mode checks passed in both empty-env and production modes.')
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
