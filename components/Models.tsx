import Link from 'next/link'
import { CLAIMS } from '@/lib/claims'
import { getPublicNprGateways, getTaxConfig, isPaddleServerCheckoutConfigured } from '@/lib/config'
import { formatPlanSeatsSummary, formatProductSeatNumbers } from '@/lib/pricing'

export default function Models() {
  const nprGateways = getPublicNprGateways()
  const tax = getTaxConfig()
  const paddleConfigured = isPaddleServerCheckoutConfigured()

  const acceptedPayments = [
    ...nprGateways.map((g) => g.label),
    ...(paddleConfigured ? ['Cards (USD via Paddle)'] : []),
  ]

  return (
    <section className="models" id="models">
      <div className="container">
        <div className="section-tag">02 — Licensing &amp; Models</div>
        <h2 className="section-title">How Modullex software is licensed</h2>

        <div className="model-grid">
          <div className="mcard">
            <div className="mcard-bar" style={{ background: '#f5b52e' }} />
            <h3 className="mcard-name">StockBill — One-Time License</h3>
            <p className="mcard-desc">
              Pay once for perpetual use of the version you purchase on{' '}
              {formatProductSeatNumbers('stockbill')}. Includes 12 months of updates,
              renewable optionally after year one.
            </p>
            <ul className="mcard-list">
              <li>{formatPlanSeatsSummary('stockbill')}</li>
              <li>Perpetual use of installed version</li>
              <li>14-day free trial before purchasing</li>
            </ul>
          </div>

          <div className="mcard">
            <div className="mcard-bar" style={{ background: '#2fb8c8' }} />
            <h3 className="mcard-name">The Planning Bord — Subscription</h3>
            <p className="mcard-desc">
              Monthly or annual subscription across {formatPlanSeatsSummary('planning-bord')}.
              Annual billing equals 10 months.
            </p>
            <ul className="mcard-list">
              <li>Active editing while subscription is paid</li>
              <li>Read-only mode after expiry — data stays exportable</li>
              <li>14-day free trial before subscribing</li>
            </ul>
          </div>

          <div className="mcard">
            <div className="mcard-bar" style={{ background: '#ef4444' }} />
            <h3 className="mcard-name">Trial &amp; Data Safety</h3>
            <p className="mcard-desc">
              Every download starts with a 14-day free trial. Without an active license
              after day 14, the app switches to read-only while keeping your data accessible.
            </p>
            <ul className="mcard-list">
              <li>Records stay viewable, printable, and exportable</li>
              <li>No forced cloud storage for daily shop/office work</li>
              {CLAIMS.guidedSetup && <li>Optional setup assistance available on request</li>}
            </ul>
          </div>
        </div>

        <div className="payment-strip">
          <div className="payment-strip-left">
            <span className="payment-label">
              {acceptedPayments.length > 0 ? 'Available Payments' : 'Payment Rails'}
            </span>
            <div className="payment-badges">
              {acceptedPayments.length > 0 ? (
                acceptedPayments.map((rail) => (
                  <span key={rail} className="payment-badge">
                    {rail}
                  </span>
                ))
              ) : (
                <span className="payment-badge">NPR manual verification &amp; USD via Paddle</span>
              )}
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {tax.label}
            </span>
          </div>

          <Link href="/terms#licensing" className="payment-terms-link">
            Licensing &amp; refund policy →
          </Link>
        </div>
      </div>
    </section>
  )
}
