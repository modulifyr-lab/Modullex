import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { getLegalConfig } from '@/lib/config'
import { formatPlanSeatsSummary } from '@/lib/pricing'

export const metadata: Metadata = {
  title: 'Terms & Licensing',
  description:
    'Terms of use separating one-time licenses (StockBill) from subscriptions (The Planning Bord), free trial behavior, and refund rules.',
}

export default function TermsPage() {
  const legal = getLegalConfig()

  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Legal</div>
            <h1 className="page-title">Terms of Use &amp; Licensing</h1>
            <p className="page-subtitle">
              Clear terms separating one-time desktop licenses from monthly or annual
              subscriptions.
            </p>
          </div>
        </section>

        <section className="legal-page">
          <div className="container">
            <div className="legal-body">
              <div
                style={{
                  padding: '14px 16px',
                  border: '1px solid var(--accent-amber)',
                  background: 'var(--surface-2)',
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  marginBottom: '28px',
                  lineHeight: 1.6,
                }}
              >
                <strong style={{ color: 'var(--accent-amber)' }}>
                  Developer / owner notice:
                </strong>{' '}
                Review these draft terms with a lawyer and accountant before public launch
                to confirm entity details, tax wording, Paddle merchant-of-record
                alignment, refund window, and governing law.
              </div>

              <div className="legal-section" id="licensing">
                <h2>1. One-Time License (StockBill)</h2>
                <p>
                  StockBill is sold under a one-time license for the number of computers
                  included in your plan ({formatPlanSeatsSummary('stockbill')}). You
                  receive perpetual use of the version licensed at purchase plus 12 months
                  of software updates. After 12 months, you may keep using that version
                  perpetually or optionally renew update access.
                </p>
              </div>

              <div className="legal-section">
                <h2>2. Subscription License (The Planning Bord)</h2>
                <p>
                  The Planning Bord is licensed on a monthly or annual subscription (
                  {formatPlanSeatsSummary('planning-bord')}; annual billing equals 10
                  months) and is NOT a perpetual ownership license. You have active editing
                  access while your subscription is paid and current. If a subscription
                  expires or is canceled, the application switches to read-only mode—your
                  records remain viewable, printable, and exportable until you renew.
                </p>
              </div>

              <div className="legal-section">
                <h2>3. 14-Day Free Trial</h2>
                <p>
                  Both applications include a 14-day free trial. After 14 days without an
                  active license key, the software enters read-only mode so your business
                  data stays viewable, printable, and exportable until activated.
                </p>
              </div>

              <div className="legal-section" id="refunds">
                <h2>4. Refunds &amp; Payments</h2>
                <p>
                  International USD orders are processed by Paddle as merchant of record.
                  Nepal NPR orders (eSewa, Khalti, Fonepay QR, or bank/ConnectIPS) are
                  verified manually against our receiving account before a license key is
                  issued. Refund window: {legal.refundWindowDays} days.{' '}
                  {legal.refundPolicyNote}
                </p>
                {legal.supportEmail && (
                  <p>
                    For refund or billing questions, contact{' '}
                    <a href={`mailto:${legal.supportEmail}`}>{legal.supportEmail}</a>.
                  </p>
                )}
              </div>

              <div className="legal-section">
                <h2>5. Governing Law</h2>
                <p>
                  These terms are governed by the {legal.governingLaw}, with jurisdiction
                  in {legal.jurisdiction}.
                </p>
              </div>

              <div className="legal-meta">
                {legal.entityName} · {legal.parentBrand} · {legal.address}
                {legal.proprietor ? ` · ${legal.proprietor}` : ''}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}