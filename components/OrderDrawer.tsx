'use client'

import { useState, useEffect } from 'react'
import { X, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react'
import type { NprGatewayConfig, TaxConfig } from '@/lib/config'
import {
  formatBillingSuffix,
  formatMoney,
  type BillingInterval,
  type PlanDefinition,
} from '@/lib/pricing'
import { useCurrency } from '@/components/CurrencyProvider'
import type { Product } from '@/lib/types'

interface OrderDrawerProps {
  open: boolean
  onClose: () => void
  product: Product
  plan: PlanDefinition
  interval: BillingInterval
  amountNpr: number
  amountUsd: number
  isFoundingNpr: boolean
  paddlePriceId: string | null
  paddleConfigured: boolean
  nprGateways: NprGatewayConfig[]
  tax: TaxConfig
}

export default function OrderDrawer({
  open,
  onClose,
  product,
  plan,
  interval,
  amountNpr,
  amountUsd,
  isFoundingNpr,
  paddlePriceId,
  paddleConfigured,
  nprGateways,
  tax,
}: OrderDrawerProps) {
  const { currency } = useCurrency()

  const [selectedGatewayId, setSelectedGatewayId] = useState<string>(
    nprGateways[0]?.id ?? ''
  )
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [phone, setPhone] = useState('')
  const [paymentReference, setPaymentReference] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [submittedOrder, setSubmittedOrder] = useState<{
    orderId: string
    message: string
  } | null>(null)

  const [selectionKey, setSelectionKey] = useState(
    `${plan.planCode}:${interval}:${currency}:${open}`
  )
  const currentKey = `${plan.planCode}:${interval}:${currency}:${open}`
  if (selectionKey !== currentKey) {
    setSelectionKey(currentKey)
    setErrorMsg('')
    setSubmittedOrder(null)
  }

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const billingSuffix = formatBillingSuffix(plan.model, interval)
  const activeGateway = nprGateways.find((g) => g.id === selectedGatewayId) ?? nprGateways[0]
  const usdCheckoutReady = Boolean(paddleConfigured && paddlePriceId)

  async function handlePaddleCheckout() {
    setErrorMsg('')
    if (!usdCheckoutReady || !paddlePriceId) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlug: product.slug,
          planCode: plan.planCode,
          interval,
          paymentMethod: 'paddle',
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim().toLowerCase(),
        }),
      })

      const data = (await res.json()) as {
        success?: boolean
        redirectUrl?: string
        message?: string
        error?: string
      }

      if (!res.ok || !data.success || !data.redirectUrl) {
        setErrorMsg(data.message ?? data.error ?? 'Card checkout is not open yet.')
        return
      }

      window.location.assign(data.redirectUrl)
    } catch {
      setErrorMsg('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleNprSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')

    if (!activeGateway) {
      setErrorMsg('No NPR payment methods are currently configured.')
      return
    }
    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail.trim())) {
      setErrorMsg('Please enter a valid email address for license delivery.')
      return
    }
    if (paymentReference.trim().length < 4) {
      setErrorMsg('Enter the payment reference / transaction ID from your receipt.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlug: product.slug,
          planCode: plan.planCode,
          interval,
          paymentMethod: activeGateway.id,
          paymentReference: paymentReference.trim(),
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim().toLowerCase(),
          businessName: businessName.trim(),
          phone: phone.trim(),
        }),
      })

      const data = (await res.json()) as {
        success?: boolean
        orderId?: string
        message?: string
      }

      if (!res.ok || !data.success || !data.orderId) {
        setErrorMsg(data.message ?? 'Could not submit your order request.')
        return
      }

      setSubmittedOrder({
        orderId: data.orderId,
        message:
          data.message ??
          'Order request received and awaiting manual verification. Your license key will be emailed once confirmed.',
      })
    } catch {
      setErrorMsg('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside className="drawer-panel">
        <div className="modal-header">
          <div>
            <div className="section-tag" style={{ marginBottom: '4px' }}>
              {currency === 'USD' ? 'International Checkout' : 'Nepal NPR Order Request'}
            </div>
            <h2 id="order-drawer-title" className="modal-title">
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            className="theme-toggle"
            aria-label="Close checkout drawer"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-summary-bar" style={{ marginBottom: '14px' }}>
          <div>
            <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              {plan.name}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {billingSuffix} · {plan.seats} {plan.seats === 1 ? 'computer' : 'computers'}
              {currency === 'NPR' && isFoundingNpr ? ' · Founding price' : ''}
            </div>
          </div>
          <strong style={{ color: 'var(--accent-amber)', fontSize: '16px' }}>
            {formatMoney(currency === 'USD' ? amountUsd : amountNpr, currency)}
          </strong>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
          {tax.note}
        </p>

        {currency === 'USD' ? (
          <div className="modal-form">
            <div className="account-field">
              <label className="account-label" htmlFor="paddle-email">
                Email (for license delivery)
              </label>
              <input
                id="paddle-email"
                type="email"
                className="wl-input"
                placeholder="you@company.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="account-field">
              <label className="account-label" htmlFor="paddle-name">
                Full Name (optional)
              </label>
              <input
                id="paddle-name"
                type="text"
                className="wl-input"
                placeholder="Your name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                disabled={submitting}
              />
            </div>

            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              International USD payments are handled securely by Paddle (merchant of
              record). Your license key is issued and emailed only after Paddle confirms
              payment.
            </p>

            {errorMsg && (
              <p className="wl-error-msg" role="alert">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              className="btn-primary btn-block"
              disabled={!usdCheckoutReady || submitting}
              onClick={handlePaddleCheckout}
            >
              <CreditCard size={15} aria-hidden="true" />
              {!usdCheckoutReady
                ? 'Orders opening soon'
                : submitting
                  ? 'Starting checkout...'
                  : `Pay ${formatMoney(amountUsd, 'USD')} ${billingSuffix}`}
            </button>
          </div>
        ) : submittedOrder ? (
          <div className="drawer-success-state">
            <div className="modal-success-badge">
              <CheckCircle2 size={15} />
              Pending Manual Verification
            </div>
            <p className="drawer-success-copy">{submittedOrder.message}</p>
            <div
              style={{
                padding: '12px',
                background: 'var(--surface-2)',
                border: '1px solid var(--border-subtle)',
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
                marginBottom: '16px',
              }}
            >
              Order ID: {submittedOrder.orderId}
            </div>
            <button type="button" className="btn-ghost btn-block" onClick={onClose}>
              Back to product page
            </button>
          </div>
        ) : nprGateways.length === 0 ? (
          <div
            style={{
              padding: '16px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-2)',
              fontSize: '13px',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
            }}
          >
            NPR payment details are not configured yet. Please check back soon or switch
            currency to USD if card checkout is available.
          </div>
        ) : (
          <form className="modal-form" onSubmit={handleNprSubmit} noValidate>
            <div className="account-field">
              <label className="account-label">1. Select Payment Method</label>
              <div className="drawer-method-grid">
                {nprGateways.map((gw) => (
                  <button
                    key={gw.id}
                    type="button"
                    className={`filter-btn${activeGateway?.id === gw.id ? ' active' : ''}`}
                    onClick={() => setSelectedGatewayId(gw.id)}
                  >
                    {gw.label}
                  </button>
                ))}
              </div>
            </div>

            {activeGateway && (
              <div
                style={{
                  padding: '14px',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--surface-2)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '13px',
                }}
              >
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {activeGateway.label} receiving details
                </div>
                {activeGateway.bankName && (
                  <div style={{ color: 'var(--text-secondary)' }}>
                    Bank: <strong>{activeGateway.bankName}</strong>
                    {activeGateway.branch ? ` (${activeGateway.branch})` : ''}
                  </div>
                )}
                <div style={{ color: 'var(--text-secondary)' }}>
                  Account name: <strong>{activeGateway.accountName}</strong>
                </div>
                {activeGateway.accountNumber && (
                  <div style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    ID / Account: <strong>{activeGateway.accountNumber}</strong>
                  </div>
                )}
                <div style={{ color: 'var(--accent-amber)' }}>
                  Amount to send: <strong>{formatMoney(amountNpr, 'NPR')}</strong>
                </div>
                {activeGateway.qrImageUrl && (
                  <div style={{ marginTop: '6px' }}>
                    <img
                      src={activeGateway.qrImageUrl}
                      alt={`${activeGateway.label} payment QR code`}
                      style={{
                        maxWidth: '180px',
                        width: '100%',
                        height: 'auto',
                        border: '1px solid var(--border-subtle)',
                        background: '#ffffff',
                        padding: '6px',
                      }}
                    />
                  </div>
                )}
                {activeGateway.instructions && (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
                    {activeGateway.instructions}
                  </p>
                )}
              </div>
            )}

            <div className="account-field">
              <label className="account-label" htmlFor="npr-reference">
                2. Payment Reference / Transaction ID *
              </label>
              <input
                id="npr-reference"
                type="text"
                className="wl-input"
                placeholder="Copy reference code from your payment receipt"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="account-field">
              <label className="account-label" htmlFor="npr-name">
                Full Name *
              </label>
              <input
                id="npr-name"
                type="text"
                className="wl-input"
                placeholder="Your full name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="account-field">
              <label className="account-label" htmlFor="npr-email">
                Email (for license delivery) *
              </label>
              <input
                id="npr-email"
                type="email"
                className="wl-input"
                placeholder="you@company.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="contact-row">
              <div className="account-field">
                <label className="account-label" htmlFor="npr-business">
                  Business / Shop Name
                </label>
                <input
                  id="npr-business"
                  type="text"
                  className="wl-input"
                  placeholder="Optional"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="account-field">
                <label className="account-label" htmlFor="npr-phone">
                  Phone
                </label>
                <input
                  id="npr-phone"
                  type="tel"
                  className="wl-input"
                  placeholder="Optional"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'flex-start',
                fontSize: '12px',
                color: 'var(--text-muted)',
              }}
            >
              <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                No key is shown here. We verify every NPR transfer against our receiving
                account first, then email your license key.
              </span>
            </div>

            {errorMsg && (
              <p className="wl-error-msg" role="alert">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="btn-primary btn-block"
              disabled={submitting}
            >
              {submitting ? 'Submitting Order...' : 'Submit Payment Reference →'}
            </button>
          </form>
        )}
      </aside>
    </div>
  )
}
