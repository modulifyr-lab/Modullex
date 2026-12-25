'use client'

import { useState, useEffect, useCallback } from 'react'
import { Check, LogOut, RefreshCw, XCircle } from 'lucide-react'
import { formatMoney } from '@/lib/pricing'
import type { CurrencyCode, OrderStatus } from '@/lib/types'

interface AdminOrderItem {
  id: string
  external_ref: string
  product_slug: string
  plan_code: string
  billing_model: string
  billing_interval: string
  seats: number
  status: OrderStatus
  amount: number
  currency: CurrencyCode
  payment_method: string
  payment_reference: string | null
  customer_name: string
  customer_email: string
  business_name: string | null
  phone: string | null
  license_id: string | null
  key_last4: string | null
  rejection_reason: string | null
  fulfilment_error: string | null
  created_at: string
  approved_at: string | null
  approved_by: string | null
}

const FILTER_TABS: Array<{ key: string; label: string }> = [
  { key: 'pending_payment', label: 'Pending Payment' },
  { key: 'needs_manual_review', label: 'Needs Manual Review' },
  { key: 'fulfilment_failed', label: 'Fulfilment Failed' },
  { key: 'active', label: 'Active' },
  { key: 'rejected', label: 'Rejected' },
  { key: '', label: 'All' },
]

export default function AdminOrdersClient() {
  const [checking, setChecking] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [email, setEmail] = useState('')
  const [csrfToken, setCsrfToken] = useState('')

  const [loginEmail, setLoginEmail] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authMessage, setAuthMessage] = useState('')
  const [authError, setAuthError] = useState('')

  const [statusFilter, setStatusFilter] = useState('pending_payment')
  const [orders, setOrders] = useState<AdminOrderItem[]>([])
  const [loading, setLoading] = useState(false)
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null)
  const [rejectDrafts, setRejectDrafts] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const fetchOrders = useCallback(async (filter: string) => {
    setLoading(true)
    setErrorMsg('')
    try {
      const qs = filter ? `?status=${encodeURIComponent(filter)}` : ''
      const res = await fetch(`/api/admin/orders${qs}`, { cache: 'no-store' })
      if (res.status === 401) {
        setAuthenticated(false)
        return
      }
      const data = await res.json()
      setOrders(Array.isArray(data.orders) ? data.orders : [])
    } catch {
      setErrorMsg('Could not load orders.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetch('/api/auth/session?scope=admin', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return
        if (data?.authenticated) {
          setAuthenticated(true)
          setEmail(data.email ?? '')
          setCsrfToken(data.csrfToken ?? '')
          fetchOrders('pending_payment')
        }
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [fetchOrders])

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault()
    setAuthError('')
    setAuthMessage('')
    setAuthBusy(true)
    try {
      const res = await fetch('/api/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim().toLowerCase(), purpose: 'admin' }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setAuthError(data.message ?? 'Could not send verification code.')
        return
      }
      setCodeSent(true)
      setAuthMessage(data.message ?? 'If authorized, a 6-digit code was sent.')
    } catch {
      setAuthError('Network error.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault()
    setAuthError('')
    setAuthBusy(true)
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim().toLowerCase(),
          code: otpCode.trim(),
          purpose: 'admin',
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setAuthError(data.message ?? 'Invalid or unauthorized code.')
        return
      }
      setAuthenticated(true)
      setEmail(data.email ?? '')
      setCsrfToken(data.csrfToken ?? '')
      setOtpCode('')
      setCodeSent(false)
      await fetchOrders(statusFilter)
    } catch {
      setAuthError('Network error.')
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
      body: JSON.stringify({ scope: 'admin' }),
    }).catch(() => undefined)
    setAuthenticated(false)
    setEmail('')
    setCsrfToken('')
    setOrders([])
  }

  async function handleApprove(orderId: string) {
    setFeedback('')
    setErrorMsg('')
    setBusyOrderId(orderId)
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/approve`, {
        method: 'POST',
        headers: { 'x-csrf-token': csrfToken },
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setErrorMsg(data.error ?? data.message ?? 'Fulfilment failed.')
      } else {
        setFeedback(data.message ?? 'Order approved and license key emailed.')
      }
      await fetchOrders(statusFilter)
    } catch {
      setErrorMsg('Network error during approval.')
    } finally {
      setBusyOrderId(null)
    }
  }

  async function handleReject(orderId: string) {
    const reason = (rejectDrafts[orderId] ?? '').trim()
    if (reason.length < 3) {
      setErrorMsg('Enter a rejection reason before rejecting.')
      return
    }
    setFeedback('')
    setErrorMsg('')
    setBusyOrderId(orderId)
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ reason }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setErrorMsg(data.error ?? 'Could not reject order.')
      } else {
        setFeedback(data.message ?? 'Order rejected.')
        setRejectDrafts((prev) => {
          const next = { ...prev }
          delete next[orderId]
          return next
        })
      }
      await fetchOrders(statusFilter)
    } catch {
      setErrorMsg('Network error during rejection.')
    } finally {
      setBusyOrderId(null)
    }
  }

  if (checking) {
    return (
      <div className="account-page">
        <div className="container">
          <p style={{ color: 'var(--text-secondary)' }}>Checking session...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="account-page">
      <div className="container">
        <div className="account-header">
          <div className="section-tag">Owner Console</div>
          <h1 className="account-title">Orders Verification</h1>
          <p className="account-subtitle">
            Verify NPR payment references against the receiving account before approving
            license issuance. Restricted to allow-listed owner emails.
          </p>
        </div>

        {!authenticated ? (
          <div className="contact-card" style={{ maxWidth: '460px' }}>
            {!codeSent ? (
              <form className="contact-form" onSubmit={handleRequestCode} noValidate>
                <div className="account-field">
                  <label className="account-label" htmlFor="admin-email">
                    Owner Email
                  </label>
                  <input
                    id="admin-email"
                    className="wl-input"
                    type="email"
                    placeholder="owner@company.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    disabled={authBusy}
                    required
                  />
                </div>
                {authError && (
                  <p className="wl-error-msg" role="alert">
                    {authError}
                  </p>
                )}
                <button type="submit" className="btn-primary btn-block" disabled={authBusy}>
                  {authBusy ? 'Sending...' : 'Request Owner Sign-In Code →'}
                </button>
              </form>
            ) : (
              <form className="contact-form" onSubmit={handleVerifyCode} noValidate>
                {authMessage && (
                  <p style={{ fontSize: '13px', color: 'var(--accent-cyan)' }}>{authMessage}</p>
                )}
                <div className="account-field">
                  <label className="account-label" htmlFor="admin-otp">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="admin-otp"
                    className="wl-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    disabled={authBusy}
                  />
                </div>
                {authError && (
                  <p className="wl-error-msg" role="alert">
                    {authError}
                  </p>
                )}
                <button type="submit" className="btn-primary btn-block" disabled={authBusy}>
                  {authBusy ? 'Verifying...' : 'Sign in to Admin →'}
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
                  Back
                </button>
              </form>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div className="filters">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.key || 'all'}
                    type="button"
                    className={`filter-btn${statusFilter === tab.key ? ' active' : ''}`}
                    onClick={() => {
                      setStatusFilter(tab.key)
                      fetchOrders(tab.key)
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{email}</span>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() => fetchOrders(statusFilter)}
                  disabled={loading}
                >
                  <RefreshCw size={13} />
                  Refresh
                </button>
                <button type="button" className="btn-ghost btn-sm" onClick={handleLogout}>
                  <LogOut size={13} />
                  Sign out
                </button>
              </div>
            </div>

            {feedback && (
              <div
                style={{
                  padding: '12px 16px',
                  border: '1px solid var(--accent-cyan)',
                  background: 'var(--surface-2)',
                  fontSize: '13px',
                }}
              >
                {feedback}
              </div>
            )}

            {errorMsg && (
              <p className="wl-error-msg" role="alert">
                {errorMsg}
              </p>
            )}

            {loading && orders.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>Loading orders...</p>
            ) : orders.length === 0 ? (
              <div className="contact-card">
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                  No orders in this status.
                </p>
              </div>
            ) : (
              orders.map((order) => {
                const canAct =
                  order.status === 'pending_payment' || order.status === 'fulfilment_failed'
                return (
                  <div key={order.id} className="contact-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        marginBottom: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                          {order.id} · {order.product_slug} / {order.plan_code} ({order.billing_interval})
                        </div>
                        <div style={{ fontSize: '18px', fontWeight: 700, marginTop: '4px' }}>
                          {formatMoney(order.amount, order.currency)} · {order.payment_method}
                        </div>
                      </div>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12px',
                          padding: '4px 10px',
                          border: '1px solid var(--border-subtle)',
                          background: 'var(--surface-2)',
                        }}
                      >
                        {order.status}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                        gap: '10px',
                        fontSize: '13px',
                        padding: '12px 0',
                        borderTop: '1px solid var(--border-subtle)',
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Customer</div>
                        <div>{order.customer_name}</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                          {order.customer_email}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Payment Reference</div>
                        <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-amber)' }}>
                          {order.payment_reference ?? '—'}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>License Last 4</div>
                        <div style={{ fontFamily: 'var(--font-mono)' }}>
                          {order.key_last4 ?? '—'}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Created</div>
                        <div>{new Date(order.created_at).toLocaleString()}</div>
                      </div>
                    </div>

                    {order.fulfilment_error && (
                      <p className="wl-error-msg" style={{ marginTop: '10px' }}>
                        Fulfilment error: {order.fulfilment_error}
                      </p>
                    )}

                    {order.rejection_reason && (
                      <p style={{ marginTop: '10px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Rejection reason: {order.rejection_reason}
                      </p>
                    )}

                    {canAct && (
                      <div
                        style={{
                          marginTop: '14px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '10px',
                          alignItems: 'center',
                        }}
                      >
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          disabled={busyOrderId === order.id}
                          onClick={() => handleApprove(order.id)}
                        >
                          <Check size={14} />
                          {order.status === 'fulfilment_failed'
                            ? 'Retry fulfilment'
                            : 'Approve & email key'}
                        </button>

                        <input
                          type="text"
                          className="wl-input"
                          style={{ maxWidth: '300px' }}
                          placeholder="Rejection reason (required to reject)"
                          value={rejectDrafts[order.id] ?? ''}
                          onChange={(e) =>
                            setRejectDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                          }
                          disabled={busyOrderId === order.id}
                        />
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          disabled={busyOrderId === order.id}
                          onClick={() => handleReject(order.id)}
                        >
                          <XCircle size={14} />
                          Reject
                        </button>
                      </div>
                    )}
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
