'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { X, Check, Copy, Download } from 'lucide-react'
import type {
  CheckoutResponse,
  Order,
  PaymentMethod,
  Product,
  ProductTier,
} from '@/lib/types'

interface CheckoutModalProps {
  open: boolean
  onClose: () => void
  product: Product
  tier: ProductTier
}

type RailTab = 'npr' | 'usd'
type NprGateway = 'esewa' | 'khalti' | 'fonepay' | 'connectips'

const NPR_GATEWAYS: { id: NprGateway; label: string; account: string }[] = [
  { id: 'esewa', label: 'eSewa', account: '9800000000 · Modulifyr' },
  { id: 'khalti', label: 'Khalti', account: 'modullex@khalti · Modulifyr' },
  { id: 'fonepay', label: 'Fonepay QR', account: 'Fonepay Merchant #MLX-402' },
  { id: 'connectips', label: 'ConnectIPS', account: 'NIC Asia · Modulifyr' },
]

function PaymentQrCode({ label }: { label: string }) {
  // Deterministic crisp SVG QR-like matrix for local preview
  const cells = [
    1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1,
    1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1,
    1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1,
    1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1,
    0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0,
    1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0,
    0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1,
    1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0,
    1, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1,
    1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0,
    1, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1,
  ]

  return (
    <div className="qr-box">
      <svg viewBox="0 0 130 130" width="112" height="112" aria-label={`${label} payment QR`}>
        <rect width="130" height="130" rx="6" fill="#ffffff" />
        {cells.map((filled, idx) => {
          if (!filled) return null
          const x = (idx % 13) * 8 + 13
          const y = Math.floor(idx / 13) * 8 + 13
          return <rect key={idx} x={x} y={y} width="7" height="7" rx="1" fill="#09090b" />
        })}
      </svg>
    </div>
  )
}

export default function CheckoutModal({
  open,
  onClose,
  product,
  tier,
}: CheckoutModalProps) {
  const isFreeTier = tier.price === '$0'

  const [railTab, setRailTab] = useState<RailTab>('npr')
  const [nprGateway, setNprGateway] = useState<NprGateway>('esewa')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [paymentRef, setPaymentRef] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [issuedOrder, setIssuedOrder] = useState<Order | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    setIssuedOrder(null)
    setErrorMsg('')
    setCopiedKey(false)
  }, [open, tier.id])

  if (!open) return null

  const activeGateway =
    NPR_GATEWAYS.find((g) => g.id === nprGateway) ?? NPR_GATEWAYS[0]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')

    const email = customerEmail.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setErrorMsg('Please enter a valid email address for license delivery.')
      return
    }

    const method: PaymentMethod = isFreeTier
      ? 'free-tier'
      : railTab === 'npr'
        ? nprGateway
        : 'paddle-usd'

    if (!isFreeTier && railTab === 'npr' && paymentRef.trim().length < 4) {
      setErrorMsg('Enter your NPR transaction / reference code (or click Auto-fill Demo Ref).')
      return
    }

    // If USD tab has a live Paddle Price ID and client token, launch Paddle overlay
    if (!isFreeTier && railTab === 'usd' && (tier.paddlePriceId || product.paddlePriceId)) {
      const priceId = (tier.paddlePriceId ?? product.paddlePriceId) as string
      const { getPaddle } = await import('@/lib/paddle.client')
      const paddle = await getPaddle()
      if (paddle) {
        paddle.Checkout.open({
          items: [{ priceId, quantity: 1 }],
          customer: { email },
        })
        onClose()
        return
      }
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          tierId: tier.id,
          customerEmail: email,
          customerName: customerName.trim() || 'Modullex Customer',
          paymentMethod: method,
          paymentReference: paymentRef.trim() || undefined,
        }),
      })

      const data = (await res.json()) as CheckoutResponse
      if (!res.ok || !data.success || !data.order) {
        setErrorMsg(data.message || 'Unable to complete checkout.')
        return
      }

      setIssuedOrder(data.order)
    } catch {
      setErrorMsg('Network error while finalizing checkout. Please retry.')
    } finally {
      setSubmitting(false)
    }
  }

  async function copyLicense() {
    if (!issuedOrder?.licenseKey) return
    await navigator.clipboard.writeText(issuedOrder.licenseKey)
    setCopiedKey(true)
    setTimeout(() => setCopiedKey(false), 2000)
  }

  function triggerInstallerBundle() {
    const primaryDownload = product.downloads[0]
    const fileName = primaryDownload?.fileName ?? `${product.slug}-${product.version}.txt`
    const content = [
      `Modullex Software Release Manifest`,
      `Product: ${product.name} (${product.codename})`,
      `Version: ${product.version}`,
      `Package: ${fileName}`,
      `Order ID: ${issuedOrder?.orderId ?? 'FREE-CORE'}`,
      `License Key: ${issuedOrder?.licenseKey ?? 'COMMUNITY-FREE-CORE'}`,
      `SHA-256: ${primaryDownload?.sha256 ?? 'verified'}`,
      ``,
      `Portal: https://modullex.modulifyr.com/account`,
      `Support: hello@modulifyr.com`,
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${product.slug}-${product.version}-license-package.txt`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="section-tag" style={{ marginBottom: '4px' }}>
              {issuedOrder ? 'License Issued' : isFreeTier ? 'Instant Download' : 'Modullex Checkout'}
            </div>
            <h2 id="checkout-modal-title" className="modal-title">
              {product.name} — {tier.name}
            </h2>
          </div>
          <button
            type="button"
            className="theme-toggle"
            aria-label="Close checkout modal"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {issuedOrder ? (
          <div className="modal-success">
            <div className="modal-success-badge">
              <Check size={14} /> Payment Verified &amp; License Registered
            </div>

            <div className="order-license-block" style={{ marginTop: '14px' }}>
              <div className="order-license-label">Your License Key</div>
              <div className="order-license-row">
                <code className="order-license-key">{issuedOrder.licenseKey}</code>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={copyLicense}
                >
                  <Copy size={13} />
                  {copiedKey ? 'Copied' : 'Copy Key'}
                </button>
              </div>
            </div>

            <div className="modal-order-meta">
              <span>Order #{issuedOrder.orderId}</span>
              <span>Registered to {issuedOrder.customerEmail}</span>
            </div>

            <div className="modal-success-actions">
              {product.downloads[0]?.downloadUrl ? (
                <a
                  href={product.downloads[0].downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <Download size={14} />
                  Download {product.downloads[0].os}
                </a>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={triggerInstallerBundle}
                >
                  <Download size={14} />
                  Download Installer Package
                </button>
              )}
              <Link
                href={`/account?email=${encodeURIComponent(issuedOrder.customerEmail)}`}
                className="btn-ghost"
                onClick={onClose}
              >
                Open in License Portal →
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modal-form" noValidate>
            <div className="modal-summary-bar">
              <span>{tier.billingLabel}</span>
              <strong style={{ color: 'var(--accent-amber)' }}>
                {tier.price}
                {tier.nprPrice ? ` / ${tier.nprPrice}` : ''}
              </strong>
            </div>

            {!isFreeTier && (
              <>
                <div className="modal-rail-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={railTab === 'npr'}
                    className={`modal-rail-tab${railTab === 'npr' ? ' modal-rail-tab--active' : ''}`}
                    onClick={() => setRailTab('npr')}
                  >
                    NPR Local QR / Gateway
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={railTab === 'usd'}
                    className={`modal-rail-tab${railTab === 'usd' ? ' modal-rail-tab--active' : ''}`}
                    onClick={() => setRailTab('usd')}
                  >
                    USD Card (Paddle)
                  </button>
                </div>

                {railTab === 'npr' ? (
                  <div className="npr-panel">
                    <div className="filters" style={{ marginBottom: '12px' }}>
                      {NPR_GATEWAYS.map((gw) => (
                        <button
                          key={gw.id}
                          type="button"
                          className={`filter-btn${nprGateway === gw.id ? ' active' : ''}`}
                          onClick={() => setNprGateway(gw.id)}
                        >
                          {gw.label}
                        </button>
                      ))}
                    </div>

                    <div className="npr-qr-row">
                      <PaymentQrCode label={activeGateway.label} />
                      <div className="npr-qr-details">
                        <div className="contact-info-label">
                          Scan via {activeGateway.label}
                        </div>
                        <div className="npr-qr-amount">
                          {tier.nprPrice ?? tier.price}
                        </div>
                        <p className="npr-qr-account">{activeGateway.account}</p>
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          style={{ marginTop: '8px' }}
                          onClick={() =>
                            setPaymentRef(
                              `TXN${Math.floor(100000 + Math.random() * 900000)}`
                            )
                          }
                        >
                          Auto-fill Demo Ref
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="usd-panel">
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      Pay securely in USD via Visa, Mastercard, or Paddle. Your permanent
                      or subscription license key is minted immediately after confirmation.
                    </p>
                  </div>
                )}
              </>
            )}

            <div className="contact-row">
              <div className="account-field">
                <label className="account-label" htmlFor="checkout-name">
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  className="wl-input"
                  placeholder="Rijan Mainali"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="account-field">
                <label className="account-label" htmlFor="checkout-email">
                  Delivery Email *
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  className="wl-input"
                  placeholder="you@company.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            {!isFreeTier && railTab === 'npr' && (
              <div className="account-field">
                <label className="account-label" htmlFor="checkout-ref">
                  {activeGateway.label} Transaction / Reference ID *
                </label>
                <input
                  id="checkout-ref"
                  type="text"
                  className="wl-input"
                  placeholder="e.g. TXN849201"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  disabled={submitting}
                />
              </div>
            )}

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
              {submitting
                ? 'Issuing License...'
                : isFreeTier
                  ? 'Generate Free Package & Key →'
                  : railTab === 'npr'
                    ? `Verify ${activeGateway.label} & Issue Key →`
                    : `Complete ${tier.price} USD Checkout →`}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
