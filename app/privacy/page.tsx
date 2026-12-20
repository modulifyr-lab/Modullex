import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { getLegalConfig } from '@/lib/config'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Privacy policy covering order handling, Paddle international checkout, email verification codes, and local desktop data.',
}

export default function PrivacyPage() {
  const legal = getLegalConfig()

  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Legal</div>
            <h1 className="page-title">Privacy Policy</h1>
            <p className="page-subtitle">
              How {legal.entityName} handles storefront order data, sign-in codes, and
              local desktop records.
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
                Verify this draft privacy policy with a lawyer before public launch to
                confirm entity details, retention periods, and applicable regional privacy
                laws.
              </div>

              <div className="legal-section">
                <h2>1. Information We Collect</h2>
                <p>
                  When you submit an NPR order request, sign in to My Account, or contact
                  us, we collect only the information needed to verify payment, deliver
                  your license key, and respond—such as your name, email address, optional
                  business name and phone number, product/plan choice, and payment
                  reference. Full license keys are not stored in plaintext in the
                  storefront database; only the license ID and last 4 characters are kept.
                </p>
              </div>

              <div className="legal-section">
                <h2>2. International Checkout (Paddle)</h2>
                <p>
                  International USD payments are handled by Paddle as merchant of record.
                  Paddle processes card details and buyer tax information under its own
                  privacy policy. We receive only the order/subscription status, price ID,
                  and customer email needed to fulfil your license.
                </p>
              </div>

              <div className="legal-section">
                <h2>3. Local Desktop Data</h2>
                <p>
                  Both StockBill and The Planning Bord keep your operational records (sales
                  bills, catalogs, Customer Khata, ledgers, projects, and backups) locally
                  on your computer.
                </p>
              </div>

              <div className="legal-section">
                <h2>4. Sign-In &amp; Security Cookies</h2>
                <p>
                  My Account and admin sign-in use single-use 6-digit email verification
                  codes and strictly necessary HTTP-only session cookies.
                </p>
              </div>

              <div className="legal-section">
                <h2>5. Contact &amp; Data Requests</h2>
                <p>
                  You may request a copy, correction, or deletion of your storefront
                  contact information subject to legal/accounting record requirements.
                  {legal.privacyEmail ? (
                    <>
                      {' '}
                      Contact{' '}
                      <a href={`mailto:${legal.privacyEmail}`}>{legal.privacyEmail}</a>.
                    </>
                  ) : null}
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