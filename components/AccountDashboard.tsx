'use client'

import { useState, useEffect, useCallback } from 'react'
import { Download, KeyRound, LogOut, Monitor, RefreshCw } from 'lucide-react'
import type { ProductReleaseInfo } from '@/lib/releases'
import { formatMoney } from '@/lib/pricing'
import type { CurrencyCode } from '@/lib/types'

interface AccountOrderItem {
  id: string
  external_ref: string
  product_slug: string
  plan_code: string
  billing_model: string
  billing_interval: string
  seats: number
  seats_used: number | null
  seats_total: number
  status: string
  license_status: string | null
  amount: number
  currency: CurrencyCode
  payment_method: string
  key_last4: string | null
  license_id: string | null
  expires_at: string | null
  updates_until: string | null
  rejection_reason: string | null
  created_at: string
  has_paddle_receipt: boolean
  activations: Array<{
    device_name: string
    platform: string | null
    last_seen_at: string | null
  }>
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return iso
  }
}

export default function AccountDashboard() {
  const [checkingSession, setCheckingSession] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [email, setEmail] = useState('')
  const [csrfToken, setCsrfToken] = useState('')

  // OTP sign-in state
  const [loginEmail, setLoginEmail] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authMessage, setAuthMessage] = useState('')
  const [authError, setAuthError] = useState('')

  // Dashboard state
  const [orders, setOrders] = useState<AccountOrderItem[]>([])
  const [releases, setReleases] = useState<Record<string, ProductReleaseInfo | undefined>>({})
  const [lookupUnavailable, setLookupUnavailable] = useState(false)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [actionBusyId, setActionBusyId] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true)
    setActionError('')
    try {
      const res = await fetch('/api/account/orders', { cache: 'no-store' })
      if (res.status === 401) {
        setAuthenticated(false)
        return
      }
      const data = await res.json()
      setOrders(Array.isArray(data.orders) ? data.orders : [])
      setReleases(data.releases ?? {})
      setLookupUnavailable(Boolean(data.licenseLookupUnavailable))
    } catch {
      setActionError('Could not load your orders right now.')
    } finally {
      setLoadingOrders(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetch('/api/auth/session?scope=account', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return
        if (data?.authenticated) {
          setAuthenticated(true)
          setEmail(data.email ?? '')
          setCsrfToken(data.csrfToken ?? '')
          loadOrders()
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
    }
  }, [loadOrders])

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault()
    setAuthError('')
    setAuthMessage('')
    setAuthBusy(true)
    try {
      const res = await fetch('/api/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim().toLowerCase(), purpose: 'account' }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setAuthError(data.message ?? 'Could not send verification code.')
        return
      }
      setCodeSent(true)
      setAuthMessage(data.message ?? 'Check your email for the 6-digit code.')
    } catch {
      setAuthError('Network error. Please try again.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault()
    setAuthError('')
    setAuthMessage('')
    setAuthBusy(true)
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim().toLowerCase(),
          code: otpCode.trim(),
          purpose: 'account',
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setAuthError(data.message ?? 'Invalid or expired code.')
        return
      }
      setAuthenticated(true)
      setEmail(data.email ?? loginEmail.trim().toLowerCase())
      setCsrfToken(data.csrfToken ?? '')
      setOtpCode('')
      setCodeSent(false)
      await loadOrders()
    } catch {
      setAuthError('Network error. Please try again.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
      },
      body: JSON.stringify({ scope: 'account' }),
    }).catch(() => undefined)
    setAuthenticated(false)
    setEmail('')
    setCsrfToken('')
    setOrders([])
  }

  async function handleReissue(orderId: string) {
    setActionNotice('')
    setActionError('')
    setActionBusyId(orderId)
    try {
      const res = await fetch('/api/account/reissue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ orderId }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setActionError(data.error ?? 'Could not request a new key.')
        return
      }
      setActionNotice(
        data.message ??
          'A new license key has been emailed to you. Your previous key will stop working.'
      )
      await loadOrders()
    } catch {
      setActionError('Network error while requesting a new key.')
    } finally {
      setActionBusyId(null)
    }
  }

  if (checkingSession) {
    return (
      <div className="account-page">
        <div className="container">
          <p style={{ color: 'var(--text-secondary)' }}>Loading account...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="account-page">
      <div className="container">
        <div className="account-header">
          <div className="section-tag">My Account</div>
          <h1 className="account-title">Orders, Licenses &amp; Downloads</h1>
          <p className="account-subtitle">
            Sign in with a one-time 6-digit email code to check order status, view
            activated computers, download installers, or request a replacement key. For
            security, full license keys are only sent by email.
          </p>
        </div>

        {!authenticated ? (
          <div className="contact-card" style={{ maxWidth: '480px' }}>
            {!codeSent ? (
              <form className="contact-form" onSubmit={handleRequestCode} noValidate>
                <div className="account-field">
                  <label className="account-label" htmlFor="acct-email">
                    Purchase Email
                  </label>
                  <input
                    id="acct-email"
                    className="wl-input"
                    type="email"
                    placeholder="you@company.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    disabled={authBusy}
                    autoComplete="email"
                    required
                  />
                </div>
                {authError && (
                  <p className="wl-error-msg" role="alert">
                    {authError}
                  </p>
                )}
                <button type="submit" className="btn-primary btn-block" disabled={authBusy}>
                  {authBusy ? 'Sending code...' : 'Send 6-digit sign-in code →'}
                </button>
              </form>
            ) : (
              <form className="contact-form" onSubmit={handleVerifyCode} noValidate>
                {authMessage && (
                  <p style={{ fontSize: '13px', color: 'var(--accent-cyan)', marginBottom: '6px' }}>
                    {authMessage}
                  </p>
                )}
                <div className="account-field">
                  <label className="account-label" htmlFor="acct-otp">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="acct-otp"
                    className="wl-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    disabled={authBusy}
                    autoComplete="one-time-code"
                  />
                </div>
                {authError && (
                  <p className="wl-error-msg" role="alert">
                    {authError}
                  </p>
                )}
                <button type="submit" className="btn-primary btn-block" disabled={authBusy}>
                  {authBusy ? 'Verifying...' : 'Sign in →'}
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-block"
                  onClick={() => {
                    setCodeSent(false)
                    setOtpCode('')
                    setAuthError('')
                  }}
                >
                  Use a different email
                </button>
              </form>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                padding: '14px 18px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--surface-2)',
              }}
            >
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                Signed in as <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn-ghost btn-sm" onClick={loadOrders} disabled={loadingOrders}>
                  <RefreshCw size={13} />
                  Refresh
                </button>
                <button type="button" className="btn-ghost btn-sm" onClick={handleLogout}>
                  <LogOut size={13} />
                  Sign out
                </button>
              </div>
            </div>

            {actionNotice && (
              <div
                style={{
                  padding: '14px 16px',
                  border: '1px solid var(--accent-cyan)',
                  background: 'var(--surface-2)',
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                }}
              >
                {actionNotice}
              </div>
            )}

            {actionError && (
              <p className="wl-error-msg" role="alert">
                {actionError}
              </p>
            )}

            {lookupUnavailable && (
              <div
                style={{
                  padding: '12px 16px',
                  border: '1px solid var(--accent-amber)',
                  background: 'var(--surface-2)',
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                }}
              >
                Live computer activation status is temporarily unavailable. Order records
                below are still shown.
              </div>
            )}

            {loadingOrders && orders.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>Loading your orders...</p>
            ) : orders.length === 0 ? (
              <div className="contact-card">
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                  No orders were found for {email}.
                </p>
              </div>
            ) : (
              orders.map((order) => {
                const rel = releases[order.product_slug]
                const productLabel =
                  order.product_slug === 'stockbill' ? 'StockBill' : 'The Planning Bord'

                return (
                  <div key={order.id} className="contact-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: '12px',
                        marginBottom: '14px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                          {productLabel} · Plan {order.plan_code} · Order {order.id}
                        </div>
                        <h2
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '20px',
                            fontWeight: 700,
                            marginTop: '4px',
                          }}
                        >
                          {formatMoney(order.amount, order.currency)}{' '}
                          <span style={{ fontSize: '13px', fontWeight: 400, color: 'var(--text-muted)' }}>
                            ({order.billing_model === 'one-time' ? 'one-time' : order.billing_interval})
                          </span>
                        </h2>
                      </div>
                      <span
                        style={{
                          padding: '4px 10px',
                          fontSize: '12px',
                          fontFamily: 'var(--font-mono)',
                          border: '1px solid var(--border-subtle)',
                          background: 'var(--surface-3)',
                          color:
                            order.status === 'active'
                              ? 'var(--accent-cyan)'
                              : order.status === 'rejected' || order.status === 'revoked'
                                ? '#ef4444'
                                : 'var(--accent-amber)',
                        }}
                      >
                        {order.status}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: '12px',
                        padding: '12px 0',
                        borderTop: '1px solid var(--border-subtle)',
                        borderBottom: '1px solid var(--border-subtle)',
                        fontSize: '13px',
                      }}
                    >
                      <div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>License Key</div>
                        <div style={{ fontFamily: 'var(--font-mono)' }}>
                          {order.key_last4 ? `•••• •••• ${order.key_last4}` : 'Not issued yet'}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
                          {order.billing_model === 'one-time' ? 'Updates Included Until' : 'Renewal / Expiry'}
                        </div>
                        <div>
                          {order.billing_model === 'one-time'
                            ? formatDate(order.updates_until)
                            : formatDate(order.expires_at)}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Seats Used</div>
                        <div>
                          {order.seats_used !== null ? `${order.seats_used} / ${order.seats_total}` : `Up to ${order.seats_total}`}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Purchased</div>
                        <div>{formatDate(order.created_at)}</div>
                      </div>
                    </div>

                    {order.rejection_reason && (
                      <p className="wl-error-msg" style={{ marginTop: '12px' }}>
                        Rejection reason: {order.rejection_reason}
                      </p>
                    )}

                    {order.activations.length > 0 && (
                      <div style={{ marginTop: '16px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '8px' }}>
                          Activated computers
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {order.activations.map((act, idx) => (
                            <div
                              key={`${act.device_name}-${idx}`}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '8px 12px',
                                background: 'var(--surface-2)',
                                border: '1px solid var(--border-subtle)',
                                fontSize: '13px',
                              }}
                            >
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                <Monitor size={14} />
                                {act.device_name}
                                {act.platform ? ` (${act.platform})` : ''}
                              </span>
                              <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                                Last seen: {formatDate(act.last_seen_at)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div
                      style={{
                        marginTop: '16px',
                        padding: '12px',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.55,
                      }}
                    >
                      <strong>How to deactivate a computer:</strong> Open {productLabel} on
                      the computer you want to remove, go to{' '}
                      <em>Settings → License → Deactivate this computer</em>, and confirm.
                      That frees the seat immediately for a new machine.
                    </div>

                    {rel && rel.artifacts.length > 0 && (
                      <div style={{ marginTop: '16px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                        {rel.artifacts.map((artifact) => (
                          <a
                            key={artifact.fileName}
                            href={artifact.url}
                            className="btn-ghost btn-sm"
                            rel="noopener noreferrer"
                          >
                            <Download size={13} />
                            {artifact.os} ({rel.version})
                          </a>
                        ))}
                      </div>
                    )}

                    <div
                      style={{
                        marginTop: '16px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '10px',
                        alignItems: 'center',
                      }}
                    >
                      {order.status === 'active' && order.license_id && (
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          disabled={actionBusyId === order.id}
                          onClick={() => handleReissue(order.id)}
                        >
                          <KeyRound size={13} />
                          {actionBusyId === order.id
                            ? 'Requesting...'
                            : 'Request a new key (revokes old key)'}
                        </button>
                      )}
                      {order.has_paddle_receipt && (
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          Invoice / receipt was sent by Paddle to {email}.
                        </span>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    </div>
  )
}