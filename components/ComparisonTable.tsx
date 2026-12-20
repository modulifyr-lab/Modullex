'use client'

import Link from 'next/link'
import { COMPARISON_ROWS, PRODUCTS } from '@/lib/data'
import { formatSeatCount, getStartingPriceSummary } from '@/lib/pricing'
import { useCurrency } from '@/components/CurrencyProvider'

export default function ComparisonTable() {
  const { formatAmount } = useCurrency()

  const stockbill = PRODUCTS.find((p) => p.slug === 'stockbill')!
  const planningBord = PRODUCTS.find((p) => p.slug === 'planning-bord')!

  const sbPrice = getStartingPriceSummary('stockbill')
  const pbPrice = getStartingPriceSummary('planning-bord')

  return (
    <section className="comparison-section" id="compare">
      <div className="container">
        <div className="sec-header">
          <div>
            <div className="section-tag">Side-by-Side Comparison</div>
            <h2 className="section-title">StockBill vs. The Planning Bord</h2>
            <p className="section-subtitle">
              Choose StockBill for retail counter POS &amp; Customer Khata, or The
              Planning Bord for multi-department ERP, BOM, accounting, and projects.
            </p>
          </div>
          <Link href="/demos" className="btn-ghost btn-sm">
            Compare details →
          </Link>
        </div>

        <div className="comparison-wrap">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Specification</th>
                <th>
                  <div className="comp-col-title">StockBill</div>
                  <div className="comp-col-sub">{stockbill.category}</div>
                </th>
                <th>
                  <div className="comp-col-title">
                    The Planning Bord{planningBord.status === 'beta' ? ' (Beta)' : ''}
                  </div>
                  <div className="comp-col-sub">{planningBord.category}</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimension}>
                  <td className="comp-dim">{row.dimension}</td>
                  <td>{row.stockbillValue}</td>
                  <td>{row.planningBordValue}</td>
                </tr>
              ))}
              <tr>
                <td className="comp-dim">Starting Price</td>
                <td>
                  <strong className="comp-price">
                    {formatAmount(sbPrice.npr, sbPrice.usd)}
                  </strong>{' '}
                  <span className="comp-price-note">
                    {sbPrice.suffix} · {formatSeatCount(sbPrice.seats)}
                  </span>
                </td>
                <td>
                  <strong className="comp-price">
                    {formatAmount(pbPrice.npr, pbPrice.usd)}
                  </strong>{' '}
                  <span className="comp-price-note">
                    {pbPrice.suffix} · {formatSeatCount(pbPrice.seats)} · annual = 10 mo
                  </span>
                </td>
              </tr>
              <tr>
                <td className="comp-dim">Product Page</td>
                <td>
                  <Link href="/products/stockbill" className="payment-terms-link">
                    Inspect StockBill →
                  </Link>
                </td>
                <td>
                  <Link href="/products/planning-bord" className="payment-terms-link">
                    Inspect The Planning Bord →
                  </Link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
