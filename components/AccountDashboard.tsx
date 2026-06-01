'use client'

import { useState } from 'react'
import type { Order } from '@/lib/types'
import { PRODUCTS, MODEL_COLORS } from '@/lib/data'

type ViewState = 'form' | 'loading' | 'results' | 'error'

function maskKey(key: string): string {
  // Shows: MFVR-????-????-????-XXXX (last group visible)
  const parts = key.split('-')
  if (parts.length !== 5) return key
  return `${parts[0]}-????-????-????-${parts[4]}`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

function getProductMeta(productId: string) {
  return PRODUCTS.find((p) => p.id === productId)
}

function OrderCard({ order }: { order: Order }) {
  const [revealed,  setRevealed]  = useState(false)
  const [copied,    setCopied]    = useState(false)
  const product = getProductMeta(order.productId)
  const color   = product ? MODEL_COLORS[product.model] : 'var(--cyan)'

  async function copyKey() {
    if (!order.licenseKey) return
    await navigator.clipboard.writeText(order.licenseKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const statusColor =
    order.status === 'active'   ? '#4ade80' :
    order.status === 'refunded' ? 'var(--amber)' :
    'var(--red)'

  return (
    <div className="order-card">
      <div className="order-card-header">
        <div className="order-card-left">
          <span className="order-codename">{order.productCodename}</span>
          {product && (
            <span
              className="order-model-tag"
              style={{ color, borderColor: `${color}4D`, background: `${color}0F` }}
            >
              {product.model}
            </span>
          )}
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
                className="order-action-btn"
                onClick={() => setRevealed((r) => !r)}
                type="button"
              >
                {revealed ? 'Hide' : 'Reveal'}
              </button>
              {revealed && (
                <button
                  className="order-action-btn order-action-btn--primary"
                  onClick={copyKey}
                  type="button"
                >
                  {copied ? 'Copied ✓' : 'Copy'}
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

      <div className="order-card-footer">
        <span className="order-ref">Order #{order.orderId}</span>
        {order.status === 'active' && product?.downloadFileName && (
          <span className="order-download-note">
            // Download available in next release
          </span>
        )}
        {order.status === 'refunded' && (
          <span className="order-refund-note">This order has been refunded</span>
        )}
      </div>
    </div>
  )
}

export default function AccountDashboard() {
  const [viewState, setViewState]   = useState<ViewState>('form')
  const [email,     setEmail]       = useState('')
  const [inputErr,  setInputErr]    = useState(false)
  const [orders,    setOrders]      = useState<Order[]>([])
  const [errorMsg,  setErrorMsg]    = useState('')

  function validate(v: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
  }

  async function handleLookup() {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !validate(trimmed)) {
      setInputErr(true)
      return
    }

    setInputErr(false)
    setViewState('loading')

    try {
      const res  = await fetch('/api/account/lookup', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: trimmed }),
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
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); handleLookup() }
  }

  function reset() {
    setViewState('form')
    setEmail('')
    setOrders([])
    setErrorMsg('')
    setInputErr(false)
  }

  return (
    <div className="account-page">
      <div className="container">

        {/* ── Header ─────────────────────────────────────── */}
        <div className="account-header">
          <div className="section-tag">Account</div>
          <h1 className="account-title">Your Purchases</h1>
          <p className="account-subtitle">
            Enter the email address you used at checkout to retrieve your
            license keys and order history.
          </p>
        </div>

        {/* ── Lookup Form ─────────────────────────────────── */}
        {viewState === 'form' && (
          <div className="account-lookup-form">
            <div className="account-field">
              <label className="account-label" htmlFor="lookup-email">
                Purchase Email
              </label>
              <div className="account-input-row">
                <input
                  id="lookup-email"
                  className={`wl-input account-input${inputErr ? ' error' : ''}`}
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setInputErr(false) }}
                  onKeyDown={handleKey}
                  autoComplete="email"
                  aria-invalid={inputErr}
                />
                <button
                  className="wl-btn account-lookup-btn"
                  onClick={handleLookup}
                  type="button"
                >
                  Look Up Orders
                </button>
              </div>
              {inputErr && (
                <p className="wl-error-msg">Enter a valid email address.</p>
              )}
            </div>
          </div>
        )}

        {/* ── Loading ─────────────────────────────────────── */}
        {viewState === 'loading' && (
          <div className="account-state-block">
            <div className="account-state-icon">⟳</div>
            <p className="account-state-text">Looking up your orders...</p>
          </div>
        )}

        {/* ── Error ───────────────────────────────────────── */}
        {viewState === 'error' && (
          <div className="account-state-block">
            <p className="account-state-error">{errorMsg}</p>
            <button className="account-retry-btn" onClick={reset} type="button">
              Try again
            </button>
          </div>
        )}

        {/* ── Results ─────────────────────────────────────── */}
        {viewState === 'results' && (
          <div className="account-results">
            <div className="account-results-header">
              <p className="account-results-meta">
                {orders.length === 0
                  ? 'No orders found for this email.'
                  : `${orders.length} order${orders.length !== 1 ? 's' : ''} found for ${email}`}
              </p>
              <button className="account-back-btn" onClick={reset} type="button">
                ← Different email
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="account-empty">
                <p className="account-empty-text">
                  No purchases found. If you believe this is an error, email{' '}
                  <a href="mailto:hello@modulifyr.com">hello@modulifyr.com</a>{' '}
                  with your order reference.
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

        {/* ── Help ────────────────────────────────────────── */}
        <div className="account-help">
          <p className="account-help-text">
            // Problems with your license?{' '}
            <a href="mailto:hello@modulifyr.com">hello@modulifyr.com</a>
          </p>
        </div>

      </div>
    </div>
  )
}