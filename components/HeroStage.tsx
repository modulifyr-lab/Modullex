'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PRODUCTS } from '@/lib/data'
import { getStartingPriceSummary } from '@/lib/pricing'
import ProductPreview from '@/components/ProductPreview'
import { useCurrency } from '@/components/CurrencyProvider'

export default function HeroStage() {
  const [activeSlug, setActiveSlug] = useState(PRODUCTS[0].slug)
  const { formatAmount } = useCurrency()

  const current = PRODUCTS.find((p) => p.slug === activeSlug) ?? PRODUCTS[0]
  const price = getStartingPriceSummary(current.slug)
  const activePrice = formatAmount(price.npr, price.usd)

  return (
    <div className="hero-right">
      <div className="hero-ambient-glow" aria-hidden="true" />
      <div className="stage-window">
        <div className="stage-topbar">
          <div className="window-dots" aria-hidden="true">
            <span className="window-dot window-dot--red" />
            <span className="window-dot window-dot--amber" />
            <span className="window-dot window-dot--green" />
          </div>

          <div className="stage-tabs" role="tablist" aria-label="Modullex desktop suites">
            {PRODUCTS.map((item) => (
              <button
                key={item.slug}
                type="button"
                role="tab"
                aria-selected={current.slug === item.slug}
                className={`stage-tab${current.slug === item.slug ? ' stage-tab--active' : ''}`}
                onClick={() => setActiveSlug(item.slug)}
              >
                {item.name}
                {item.status === 'beta' ? ' (Beta)' : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="stage-preview-frame">
          <ProductPreview
            src={current.previewImage || undefined}
            alt={`${current.name} desktop workspace preview`}
            title={current.name}
          />
        </div>

        <div className="stage-footer">
          <div className="stage-meta">
            <div className="stage-title-row">
              <span className="stage-name">{current.name}</span>
              {current.status === 'beta' && (
                <span className="stage-version">Beta</span>
              )}
            </div>
            <div className="stage-meta-inline">
              <span>{current.platforms.join(' · ')}</span>
              <span aria-hidden="true">·</span>
              <strong style={{ color: 'var(--accent-amber)' }}>
                From {activePrice} {price.suffix}
              </strong>
            </div>
          </div>

          <Link href={`/products/${current.slug}`} className="stage-inspect-link">
            Inspect Product →
          </Link>
        </div>
      </div>
    </div>
  )
}
