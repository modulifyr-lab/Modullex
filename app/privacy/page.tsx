import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Privacy Policy — Modulifyr Virtual',
  description: 'Privacy policy for Modulifyr Virtual. Consumer software products sold directly by Modulifyr.',
}

export default function PrivacyPage() {
  return (
    <>
      <Nav />
      <div className="container">
        <div className="page-hero">
          <div className="page-hero-inner">
            <div className="section-tag">Legal</div>
            <h1 className="page-title">Privacy Policy</h1>
            <p className="page-subtitle">
              How Modulifyr Virtual collects, uses, and protects your data when you purchase and use our software products.
            </p>
          </div>
        </div>

        <div className="legal-page">
          <div className="legal-body">
            <section className="legal-section">
              <h2>Information We Collect</h2>
              <p>
                When you purchase software from Modulifyr Virtual, we collect information necessary to process your purchase and deliver your license. This includes your email address, payment information processed securely through Paddle (our payment provider), and the products you have purchased. We do not collect unnecessary personal data beyond what is required for transaction processing and license delivery.
              </p>
            </section>

            <section className="legal-section">
              <h2>How We Use Your Information</h2>
              <p>
                We use your email address exclusively to deliver license keys, send purchase confirmations, and respond to support requests. We do not send marketing emails unless you have explicitly opted in. Your payment information is handled entirely by Paddle and is never stored on our servers.
              </p>
            </section>

            <section className="legal-section">
              <h2>Payment Processing</h2>
              <p>
                All payments are processed by Paddle.com, a licensed payment provider. Modulifyr Virtual never sees or stores your credit card or payment details. Paddle's privacy policy governs their data handling practices. You can review Paddle&apos;s privacy policy at paddle.com/privacy.
              </p>
            </section>

            <section className="legal-section">
              <h2>License Key Storage</h2>
              <p>
                License keys are generated using the Modulifyr Licensing Service and stored securely. Your license key is displayed on your account dashboard and sent to your email at the time of purchase. You are responsible for keeping your license key confidential.
              </p>
            </section>

            <section className="legal-section">
              <h2>Data Retention</h2>
              <p>
                Purchase records are retained for accounting purposes for a minimum of 7 years as required by applicable law. License keys remain active for the lifetime of the product unless a refund is issued. If a refund is processed, the associated license key is deactivated.
              </p>
            </section>

            <section className="legal-section">
              <h2>Your Rights</h2>
              <p>
                You have the right to request a copy of any personal data we hold about you, to request correction of inaccurate data, and to request deletion of your data where it is not required for legal or accounting compliance. To exercise these rights, contact us at hello@modulifyr.com with the subject line "Privacy Request".
              </p>
            </section>

            <section className="legal-section">
              <h2>Cookies</h2>
              <p>
                Our website uses minimal cookies necessary for the functioning of the shopping cart and session management. We do not use advertising or tracking cookies. The account lookup feature uses a session token stored in localStorage for your convenience.
              </p>
            </section>

            <section className="legal-section">
              <h2>Third-Party Services</h2>
              <p>
                We use the following third-party services: Paddle for payment processing, Supabase for order storage, and Vercel for website hosting. Each service&apos;s data handling is governed by their respective privacy policies.
              </p>
            </section>

            <section className="legal-section">
              <h2>Contact</h2>
              <p>
                For privacy-related questions or to submit a data request, email hello@modulifyr.com with the subject line "Privacy Request". We will respond within 30 days.
              </p>
            </section>

            <div className="legal-meta" style={{ marginTop: '48px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
              Effective: June 2026 · Modulifyr Virtual · A division of Modulifyr · Sole Proprietor: Rijan Mainali · Birtamode, Jhapa, Nepal
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  )
}