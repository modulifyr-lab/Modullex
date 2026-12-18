import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Terms & Licensing',
  description:
    'Terms of use, software licensing summary, and refund policy for Modullex by Modulifyr.',
}

export default function TermsPage() {
  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Legal</div>
            <h1 className="page-title">Terms of Use &amp; Licensing</h1>
            <p className="page-subtitle">
              Clear licensing terms, permanent ownership guarantees, and our 48-hour
              refund window for Modullex software.
            </p>
          </div>
        </section>

        <section className="legal-page">
          <div className="container">
            <div className="legal-body">
              <div className="legal-section" id="licensing">
                <h2>License Grant &amp; Permanent Ownership</h2>
                <p>
                  Products sold under the One-Time Purchase model grant a permanent,
                  non-transferable license for the stated number of machine activations.
                  There are no recurring fees or forced annual renewals—minor and security
                  updates for that major release are included at no extra cost.
                </p>
              </div>

              <div className="legal-section">
                <h2>Freemium &amp; Subscription Products</h2>
                <p>
                  Freemium tools include a permanent free core tier with optional paid
                  upgrades. Subscription services (such as hosted multi-region monitoring)
                  are billed monthly or annually and may be cancelled anytime before the
                  next billing cycle.
                </p>
              </div>

              <div className="legal-section">
                <h2>48-Hour Refund Policy</h2>
                <p>
                  We offer a 48-hour refund window from the time of purchase if a product
                  does not match your workflow or supported environment. Email{' '}
                  <a href="mailto:hello@modulifyr.com">hello@modulifyr.com</a> with your
                  order ID and product name. Refunded license keys are automatically
                  deactivated.
                </p>
              </div>

              <div className="legal-section">
                <h2>Pricing, Payments &amp; Governing Law</h2>
                <p>
                  Pricing is displayed in USD and equivalent NPR where supported. Local
                  payments via eSewa, Khalti, Fonepay, and ConnectIPS as well as global card
                  checkout via Paddle are accepted. These terms are governed by the laws of
                  Nepal.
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