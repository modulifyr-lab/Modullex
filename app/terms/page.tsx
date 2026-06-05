import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Terms of Service — Modulifyr Virtual',
  description: 'Terms of service for Modulifyr Virtual. Consumer software products sold directly by Modulifyr.',
}

export default function TermsPage() {
  return (
    <>
      <Nav />
      <div className="container">
        <div className="page-hero">
          <div className="page-hero-inner">
            <div className="section-tag">Legal</div>
            <h1 className="page-title">Terms of Service</h1>
            <p className="page-subtitle">
              The terms under which Modulifyr Virtual sells and licenses software products to end users.
            </p>
          </div>
        </div>

        <div className="legal-page">
          <div className="legal-body">
            <section className="legal-section">
              <h2>License Grant</h2>
              <p>
                When you purchase software from Modulifyr Virtual, you receive a non-exclusive, non-transferable license to use that software on a permanent basis, subject to these terms. Ownership of the software remains with Modulifyr. The license is tied to the original purchaser and may not be resold, gifted, or transferred to another party.
              </p>
            </section>

            <section className="legal-section">
              <h2>Permanent Ownership</h2>
              <p>
                Purchases are one-time payments granting permanent license. There are no subscription fees, recurring charges, or ongoing costs after the initial purchase. Updates and patches released during the active support period are included at no additional cost. Products marked as "One-time" are yours permanently after purchase.
              </p>
            </section>

            <section className="legal-section">
              <h2>Pricing and Payment</h2>
              <p>
                All prices are listed in USD unless otherwise specified. Prices are subject to change without notice. Products in development may have estimated pricing that changes before release. You agree to pay the price displayed at the time of purchase. Payment is processed securely through Paddle.
              </p>
            </section>

            <section className="legal-section">
              <h2>Refund Policy</h2>
              <p>
                We offer a 48-hour refund window from the time of purchase. To request a refund, email hello@modulifyr.com with your order confirmation and the product name. After 48 hours, purchases are final and non-refundable. This policy exists because license keys are displayed upon purchase completion, making it impractical to revoke access after this window.
              </p>
            </section>

            <section className="legal-section">
              <h2>Product Availability</h2>
              <p>
                Products marked as "In Development" are not yet available for download. Estimated pricing and descriptions are subject to change before release. Joining the waitlist does not guarantee access or the estimated price. You will be notified when a product becomes available.
              </p>
            </section>

            <section className="legal-section">
              <h2>Freemium Products</h2>
              <p>
                Products with a free tier are subject to the same license terms as paid products, limited to the free tier usage. Free tier usage may be subject to limitations on features, storage, or usage volume. Paid upgrades remove these limitations.
              </p>
            </section>

            <section className="legal-section">
              <h2>License Key Security</h2>
              <p>
                You are responsible for keeping your license key confidential and secure. Modulifyr is not liable for unauthorized use of your license key. If your license key is compromised, contact hello@modulifyr.com immediately to request a rotation.
              </p>
            </section>

            <section className="legal-section">
              <h2>Supported Platforms</h2>
              <p>
                Software is provided for the platforms explicitly listed on the product page. We do not guarantee compatibility with future operating system versions, hardware configurations, or third-party software not listed as supported. Minimum system requirements are listed on each product page.
              </p>
            </section>

            <section className="legal-section">
              <h2>Disclaimer</h2>
              <p>
                Software is provided "as is" without warranty of any kind. Modulifyr disclaims all warranties, express or implied, including merchantability, fitness for a particular purpose, and non-infringement. We do not guarantee that the software will meet your specific requirements or that the software will be uninterrupted, timely, or error-free.
              </p>
            </section>

            <section className="legal-section">
              <h2>Limitation of Liability</h2>
              <p>
                To the maximum extent permitted by law, Modulifyr shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the software, including but not limited to loss of data, loss of profits, or business interruption, regardless of whether such damages were foreseeable or whether Modulifyr was advised of the possibility of such damages.
              </p>
            </section>

            <section className="legal-section">
              <h2>Modulifyr Speedline Products</h2>
              <p>
                Desktop games published by Modulifyr Speedline are subject to the Speedline End User License Agreement (EULA) in addition to these terms. The Speedline EULA is presented at the time of game purchase and governs the specific terms for game software.
              </p>
            </section>

            <section className="legal-section">
              <h2>Termination</h2>
              <p>
                Your license terminates automatically if you violate these terms. We reserve the right to deactivate license keys associated with fraudulent purchases, chargebacks, or violations of these terms. Termination does not entitle you to a refund.
              </p>
            </section>

            <section className="legal-section">
              <h2>Governing Law</h2>
              <p>
                These terms are governed by the laws of Nepal. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts of Nepal. If you are located outside Nepal, you are responsible for compliance with your local laws.
              </p>
            </section>

            <section className="legal-section">
              <h2>Contact</h2>
              <p>
                Questions about these terms? Email hello@modulifyr.com with the subject line "Terms Question".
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