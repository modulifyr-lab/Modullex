import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import ContactForm from '@/components/ContactForm'

export const metadata: Metadata = {
  title: 'Contact & Support',
  description:
    'Contact Modullex by Modulifyr for licensing, local NPR payments, technical support, or custom installation.',
}

export default function ContactPage() {
  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Support &amp; Sales</div>
            <h1 className="page-title">Contact Modullex</h1>
            <p className="page-subtitle">
              Questions about licensing, local NPR payment settlement, technical support,
              or custom onboarding? Reach our engineering team directly.
            </p>
          </div>
        </section>

        <section className="contact-section">
          <div className="container">
            <div className="contact-grid">
              <ContactForm />

              <aside className="contact-card">
                <div className="section-tag">Direct Channels</div>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '20px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  Talk directly with Modulifyr
                </h2>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    marginTop: '8px',
                    lineHeight: 1.65,
                  }}
                >
                  Every inquiry goes straight to our engineering &amp; licensing desk—no
                  automated chatbot queues.
                </p>

                <div className="contact-info-list">
                  <div className="contact-info-item">
                    <div className="contact-info-label">Email</div>
                    <div className="contact-info-val">
                      <a href="mailto:hello@modulifyr.com">hello@modulifyr.com</a>
                    </div>
                  </div>

                  <div className="contact-info-item">
                    <div className="contact-info-label">WhatsApp / Phone (Nepal)</div>
                    <div className="contact-info-val">
                      <a
                        href="https://wa.me/9779800000000"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Message on WhatsApp ↗
                      </a>
                    </div>
                  </div>

                  <div className="contact-info-item">
                    <div className="contact-info-label">Accepted NPR Payment Rails</div>
                    <div className="contact-info-val">
                      eSewa · Khalti · Fonepay · ConnectIPS
                    </div>
                  </div>

                  <div className="contact-info-item">
                    <div className="contact-info-label">Studio Location</div>
                    <div className="contact-info-val">
                      Birtamode, Jhapa, Nepal
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
