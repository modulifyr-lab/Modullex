import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Privacy policy for Modullex, a commercial software division of Modulifyr.',
}

export default function PrivacyPage() {
  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Legal</div>
            <h1 className="page-title">Privacy Policy</h1>
            <p className="page-subtitle">
              How Modullex collects, uses, and protects your data when you purchase and
              run our software products.
            </p>
          </div>
        </section>

        <section className="legal-page">
          <div className="container">
            <div className="legal-body">
              <div className="legal-section">
                <h2>Information We Collect</h2>
                <p>
                  When you purchase software from Modullex, we collect only the information
                  needed to fulfil your order and deliver your license key—specifically
                  your email address, optional name, and purchased product metadata. Card
                  payments are processed by Paddle, and local NPR payments are settled via
                  verified gateways.
                </p>
              </div>

              <div className="legal-section">
                <h2>How We Use Your Information</h2>
                <p>
                  Your email address is used strictly to deliver license keys, send order
                  confirmations, notify you of releases you opted into, and respond to
                  support inquiries. We do not sell user data or run third-party ad
                  trackers.
                </p>
              </div>

              <div className="legal-section">
                <h2>Offline Software &amp; Telemetry</h2>
                <p>
                  Modullex desktop products are built local-first. Your business ledgers,
                  API collections, and local markdown vaults stay on your own hardware and
                  are never uploaded to Modulifyr servers unless you explicitly configure
                  an encrypted sync service.
                </p>
              </div>

              <div className="legal-section">
                <h2>Data Retention &amp; Your Rights</h2>
                <p>
                  Order records are retained for accounting compliance. You may request a
                  copy, correction, or deletion of your personal contact details anytime by
                  emailing <a href="mailto:hello@modulifyr.com">hello@modulifyr.com</a>.
                </p>
              </div>

              <div className="legal-meta">
                Effective: June 2026 · Modullex · A division of Modulifyr · Birtamode, Jhapa, Nepal · Sole Proprietor: Rijan Mainali
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}