import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import ContactForm from '@/components/ContactForm'
import { getLegalConfig, getPublicNprGateways } from '@/lib/config'
import { buildWhatsAppOrderUrl } from '@/lib/data'

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Contact Modullex for licensing questions, account support, or product inquiries.',
}

export default function ContactPage() {
  const legal = getLegalConfig()
  const gateways = getPublicNprGateways()
  const whatsappUrl = buildWhatsAppOrderUrl(
    'Hi Modullex, I have a question about StockBill or The Planning Bord.'
  )

  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Support</div>
            <h1 className="page-title">Contact Modullex</h1>
            <p className="page-subtitle">
              Questions about StockBill, The Planning Bord, licensing, or an existing
              order? Send a message below.
            </p>
          </div>
        </section>

        <section className="contact-section">
          <div className="container">
            <div className="contact-grid">
              <ContactForm />

              <aside className="contact-card">
                <div className="section-tag">Direct Details</div>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '20px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  {legal.entityName} ({legal.parentBrand})
                </h2>

                <div className="contact-info-list">
                  {legal.supportEmail && (
                    <div className="contact-info-item">
                      <div className="contact-info-label">Email</div>
                      <div className="contact-info-val">
                        <a href={`mailto:${legal.supportEmail}`}>{legal.supportEmail}</a>
                      </div>
                    </div>
                  )}

                  {whatsappUrl && (
                    <div className="contact-info-item">
                      <div className="contact-info-label">WhatsApp</div>
                      <div className="contact-info-val">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Message on WhatsApp ↗
                        </a>
                      </div>
                    </div>
                  )}

                  {gateways.length > 0 && (
                    <div className="contact-info-item">
                      <div className="contact-info-label">Configured NPR Payment Rails</div>
                      <div className="contact-info-val">
                        {gateways.map((g) => g.label).join(' · ')}
                      </div>
                    </div>
                  )}

                  <div className="contact-info-item">
                    <div className="contact-info-label">Location</div>
                    <div className="contact-info-val">{legal.address}</div>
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
