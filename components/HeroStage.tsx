'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PRODUCTS } from '@/lib/data'
import ProductPreview from '@/components/ProductPreview'

export default function HeroStage() {
  const [activeSlug, setActiveSlug] = useState(PRODUCTS[0].slug)

  const current =
    PRODUCTS.find((p) => p.slug === activeSlug) ?? PRODUCTS[0]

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

          <div className="stage-tabs" role="tablist" aria-label="Modullex products">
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
              </button>
            ))}
          </div>
        </div>

        <div className="stage-preview-frame">
          <ProductPreview
            src={current.previewImage}
            alt={`${current.name} preview`}
            variant={current.previewVariant}
            codename={current.codename}
            title={current.name}
          />
        </div>

        <div className="stage-footer">
          <div className="stage-meta">
            <div className="stage-title-row">
              <span className="stage-name">{current.name}</span>
              <span className="stage-version">{current.version}</span>
            </div>
            <div className="stage-platforms">
              {current.platforms.map((platform) => (
                <span key={platform} className="platform-pill">
                  {platform}
                </span>
              ))}
              <span className="platform-pill">{current.startingPrice}</span>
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
