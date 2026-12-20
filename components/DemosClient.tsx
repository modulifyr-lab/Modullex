'use client'

import Link from 'next/link'
import { Download, MessageCircle } from 'lucide-react'
import { PRODUCTS, TRIAL_EXPLANATION, buildWhatsAppOrderUrl } from '@/lib/data'
import { formatProductSeatNumbers, getStartingPriceSummary } from '@/lib/pricing'
import ComparisonTable from '@/components/ComparisonTable'
import SecurityNote from '@/components/SecurityNote'
import { useCurrency } from '@/components/CurrencyProvider'

export default function DemosClient() {
  const { formatAmount } = useCurrency()
  const stockbill = PRODUCTS.find((p) => p.slug === 'stockbill')!
  const planningBord = PRODUCTS.find((p) => p.slug === 'planning-bord')!

  const sbPrice = getStartingPriceSummary('stockbill')
  const pbPrice = getStartingPriceSummary('planning-bord')

  const walkthroughWaUrl = buildWhatsAppOrderUrl(
    'Hi Modullex, I have a question about trying StockBill or The Planning Bord.'
  )

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="section-tag">Product Comparison &amp; Free Trial</div>
          <h1 className="page-title">Compare Products</h1>
          <p className="page-subtitle">
            Compare StockBill and The Planning Bord side-by-side. Both include a 14-day
            free trial before you need a license key.
          </p>
        </div>
      </section>

      <ComparisonTable />

      <hr className="section-div" />

      <section className="demos-live-section">
        <div className="container">
          <div className="sec-header">
            <div>
              <div className="section-tag">Evaluate on your own machine</div>
              <h2 className="section-title">Start with the 14-day free trial</h2>
              <p className="section-subtitle">{TRIAL_EXPLANATION}</p>
            </div>
          </div>

          <div className="demo-fallback-grid">
            <div className="demo-fallback-card">
              <div className="bento-kicker">StockBill · {stockbill.category}</div>
              <h3 className="bento-title">One-time retail POS &amp; Khata</h3>
              <p className="bento-desc">
                From {formatAmount(sbPrice.npr, sbPrice.usd)} {sbPrice.suffix}. Perpetual
                use of your installed version on {formatProductSeatNumbers('stockbill')}{' '}
                plus 12 months of updates.
              </p>
              <div className="direct-channels" style={{ marginTop: '20px' }}>
                <Link href="/products/stockbill#downloads" className="btn-primary btn-sm">
                  <Download size={14} aria-hidden="true" />
                  Download free trial
                </Link>
                <Link href="/products/stockbill" className="btn-ghost btn-sm">
                  View pricing
                </Link>
              </div>
            </div>

            <div className="demo-fallback-card">
              <div className="bento-kicker">
                The Planning Bord{planningBord.status === 'beta' ? ' · Beta' : ''}
              </div>
              <h3 className="bento-title">Local desktop ERP subscription</h3>
              <p className="bento-desc">
                From {formatAmount(pbPrice.npr, pbPrice.usd)} {pbPrice.suffix} (annual
                billing equals 10 months). Includes inventory &amp; BOM, orders, general
                ledger, Gantt projects, CRM, and HR.
              </p>
              <div className="direct-channels" style={{ marginTop: '20px' }}>
                <Link
                  href="/products/planning-bord#downloads"
                  className="btn-primary btn-sm"
                >
                  <Download size={14} aria-hidden="true" />
                  Download free trial
                </Link>
                {walkthroughWaUrl ? (
                  <a
                    href={walkthroughWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost btn-sm"
                  >
                    <MessageCircle size={14} aria-hidden="true" />
                    Ask on WhatsApp
                  </a>
                ) : (
                  <Link href="/contact" className="btn-ghost btn-sm">
                    Ask a question
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: '40px' }}>
            <SecurityNote />
          </div>
        </div>
      </section>
    </>
  )
}
