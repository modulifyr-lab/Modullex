'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Download, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react'
import type { Order, Product, ProductDownload } from '@/lib/types'
import { PRODUCTS, MODEL_COLORS } from '@/lib/data'

type ViewState = 'form' | 'loading' | 'results' | 'error'

function maskKey(key: string): string {
  const parts = key.split('-')
  if (parts.length !== 5) return key
  return `${parts[0]}-????-????-????-${parts[4]}`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function getProductMeta(productId: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === productId)
}

function OrderCard({ order }: { order: Order }) {
  const [revealed, setRevealed] = useState(false)
  const [copiedKey, setCopiedKey] = useState(false)
  const [copiedSha, setCopiedSha] = useState<string | null>(null)
  const [showChangelog, setShowChangelog] = useState(false)

  const product = getProductMeta(order.productId)
  const color = product ? MODEL_COLORS[product.pricingModel] : 'var(--accent-cyan)'

  async function copyKey() {
    if (!order.licenseKey) return
    await navigator.clipboard.writeText(order.licenseKey)
    setCopiedKey(true)
    setTimeout(() => setCopiedKey(false), 2000)
  }

  async function copyChecksum(dl: ProductDownload) {
    await navigator.clipboard.writeText(dl.sha256)
    setCopiedSha(dl.fileName)
    setTimeout(() => setCopiedSha(null), 2000)
  }

  function downloadInstallerManifest(dl: ProductDownload) {
    const content = [
      `Modullex Verified Software Package`,
      `Product: ${product?.name ?? order.productCodename} (${product?.version ?? ''})`,
      `Target OS: ${dl.os}`,
      `Installer Binary: ${dl.fileName} (${dl.size})`,
      `SHA-256: ${dl.sha256}`,
      `Order ID: ${order.orderId}`,
      `License Key: ${order.licenseKey ?? 'Pending'}`,
      ``,
      `Portal: https://modullex.modulifyr.com/account`,
      `Support: hello@modulifyr.com`,
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${dl.fileName}.license-bundle.txt`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const statusColor =
    order.status === 'active'
      ? 'var(--accent-emerald)'
      : order.status === 'refunded'
        ? 'var(--accent-amber)'
        : 'var(--accent-coral)'

  return (
    <div className="order-card">
      <div className="order-card-header">
        <div className="order-card-left">
          <span className="order-codename">
            {product?.name ?? order.productCodename}
          </span>
          {product && (
            <span
              className="model-tag"
              style={{ color, borderColor: `${color}4D`, background: `${color}14` }}
            >
              {product.pricingModel}
            </span>
          )}
          {product && <span className="platform-pill">{product.version}</span>}
        </div>
        <div className="order-meta-right">
          <span className="order-date">{formatDate(order.createdAt)}</span>
          <span className="order-status" style={{ color: statusColor }}>
            {order.status}
          </span>
        </div>
      </div>

      {order.licenseKey ? (
        <div className="order-license-block">
          <div className="order-license-label">License Key</div>
          <div className="order-license-row">
            <code className="order-license-key">
              {revealed ? order.licenseKey : maskKey(order.licenseKey)}
            </code>
            <div className="order-license-actions">
              <button
                className="btn-ghost btn-sm"
                onClick={() => setRevealed((r) => !r)}
                type="button"
              >
                {revealed ? 'Hide' : 'Reveal'}
              </button>
              {revealed && (
                <button
                  className="btn-primary btn-sm"
                  onClick={copyKey}
                  type="button"
                >
                  {copiedKey ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="order-license-pending">
          // License key pending — check back shortly or contact hello@modulifyr.com
        </div>
      )}

      {order.status === 'active' && product && product.downloads.length > 0 && (
        <div className="portal-downloads">
          <div className="order-license-label">Download Center</div>
          <div className="portal-download-list">
            {product.downloads.map((dl) => (
              <div key={dl.fileName} className="portal-download-row">
                <div>
                  <div className="portal-dl-os">
                    {dl.os} · <span style={{ color: 'var(--text-muted)' }}>{dl.size}</span>
                  </div>
                  <div className="portal-dl-file">{dl.fileName}</div>
                </div>
                <div className="portal-dl-actions">
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => copyChecksum(dl)}
                    title={`SHA-256: ${dl.sha256}`}
                  >
                    {copiedSha === dl.fileName ? 'SHA Copied' : 'Copy SHA-256'}
                  </button>
                  {dl.downloadUrl ? (
                    <a
                      href={dl.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary btn-sm"
                    >
                      <Download size={13} />
                      Download
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => downloadInstallerManifest(dl)}
                    >
                      <Download size={13} />
                      Download
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="order-card-footer">
        <span>Order #{order.orderId}</span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {product && product.changelog.length > 0 && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setShowChangelog((prev) => !prev)}
            >
              Release Changelog
              {showChangelog ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
          {product && (
            <Link href={`/products/${product.slug}`} className="payment-terms-link">
              Product Specs →
            </Link>
          )}
        </div>
      </div>

      {showChangelog && product && (
        <div className="portal-changelog">
          {product.changelog.map((entry) => (
            <div key={entry.version} className="portal-changelog-entry">
              <div className="portal-changelog-head">
                <strong>{entry.version}</strong>
                <span>{entry.date}</span>
              </div>
              <ul className="portal-changelog-notes">
                {entry.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function AccountDashboard() {
  const [viewState, setViewState] = useState<ViewState>('form')
  const [email, setEmail] = useState('')
  const [reference, setReference] = useState('')
  const [inputErr, setInputErr] = useState(false)
  const [orders, setOrders] = useState<Order[]>([])
  const [errorMsg, setErrorMsg] = useState('')

  function validate(v: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
  }

  const runLookup = useCallback(async (targetEmail: string, targetRef?: string) => {
    const trimmed = targetEmail.trim().toLowerCase()
    if (!trimmed || !validate(trimmed)) {
      setInputErr(true)
      return
    }

    setInputErr(false)
    setViewState('loading')

    try {
      const res = await fetch('/api/account/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmed,
          reference: targetRef?.trim() || undefined,
        }),
      })
      const data = await res.json()

      if (res.status === 429) {
        setErrorMsg('Too many attempts. Try again in a minute.')
        setViewState('error')
        return
      }

      if (!res.ok || data.error) {
        setErrorMsg(data.error ?? 'Something went wrong.')
        setViewState('error')
        return
      }

      setOrders(data.orders ?? [])
      setViewState('results')
    } catch {
      setErrorMsg('Network error. Check your connection.')
      setViewState('error')
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const queryEmail = new URLSearchParams(window.location.search).get('email')
    if (queryEmail && validate(queryEmail)) {
      setEmail(queryEmail)
      void runLookup(queryEmail)
    }
  }, [runLookup])

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault()
    await runLookup(email, reference)
  }

  function loadDemoAccount() {
    const demoEmail = 'demo@modulifyr.com'
    setEmail(demoEmail)
    setReference('')
    void runLookup(demoEmail)
  }

  function reset() {
    setViewState('form')
    setEmail('')
    setReference('')
    setOrders([])
    setErrorMsg('')
    setInputErr(false)
  }

  return (
    <div className="account-page">
      <div className="container">
        <div className="account-header">
          <div className="section-tag">License Portal</div>
          <h1 className="account-title">Licenses, Downloads &amp; Changelogs</h1>
          <p className="account-subtitle">
            Enter your checkout email address—and optionally your order or license ID—to
            access license keys, verified OS installers, SHA-256 checksums, and release notes.
          </p>
        </div>

        {viewState === 'form' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '640px' }}>
            <form className="account-lookup-form" onSubmit={handleLookup} noValidate>
              <div className="account-field-grid">
                <div className="account-field">
                  <label className="account-label" htmlFor="lookup-email">
                    Purchase Email *
                  </label>
                  <input
                    id="lookup-email"
                    className={`wl-input${inputErr ? ' error' : ''}`}
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setInputErr(false)
                    }}
                    autoComplete="email"
                    aria-invalid={inputErr}
                  />
                </div>

                <div className="account-field">
                  <label className="account-label" htmlFor="lookup-ref">
                    Order / License ID (Optional)
                  </label>
                  <input
                    id="lookup-ref"
                    className="wl-input"
                    type="text"
                    placeholder="e.g. MLX-2026-8419"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </div>
              </div>

              {inputErr && (
                <p className="wl-error-msg" style={{ marginBottom: '12px' }}>
                  Enter a valid purchase email address.
                </p>
              )}

              <button className="btn-primary btn-block" type="submit">
                Look Up Licenses &amp; Downloads →
              </button>
            </form>

            <div className="demo-seed-bar">
              <span>Want to preview the portal?</span>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={loadDemoAccount}
              >
                Load Demo Orders (demo@modulifyr.com) →
              </button>
            </div>
          </div>
        )}

        {viewState === 'loading' && (
          <div className="account-state-block">
            <p className="account-state-text">Looking up your Modullex orders...</p>
          </div>
        )}

        {viewState === 'error' && (
          <div className="account-state-block">
            <p className="account-state-error">{errorMsg}</p>
            <button className="btn-ghost btn-sm" onClick={reset} type="button">
              Try Again
            </button>
          </div>
        )}

        {viewState === 'results' && (
          <div>
            <div className="account-results-header">
              <p className="account-results-meta">
                {orders.length === 0
                  ? `No matching orders found for ${email}`
                  : `${orders.length} order${orders.length !== 1 ? 's' : ''} found for ${email}`}
              </p>
              <button className="btn-ghost btn-sm" onClick={reset} type="button">
                ← New Lookup
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="account-empty">
                <p className="account-empty-text">
                  No purchases matched your lookup. Purchased via eSewa, Khalti, Fonepay,
                  or ConnectIPS and waiting for manual verification? Reach out via our{' '}
                  <Link href="/contact">Contact page</Link> or email{' '}
                  <a href="mailto:hello@modulifyr.com">hello@modulifyr.com</a> with your
                  payment receipt.
                </p>
              </div>
            ) : (
              <div className="orders-list">
                {orders.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="account-help">
          <p className="account-help-text">
            // Need a machine reset or invoice copy?{' '}
            <Link href="/contact" style={{ color: 'var(--accent-cyan)' }}>
              Open a Support Request
            </Link>{' '}
            or email <a href="mailto:hello@modulifyr.com">hello@modulifyr.com</a>
          </p>
        </div>
      </div>
    </div>
  )
}