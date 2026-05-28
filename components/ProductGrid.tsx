'use client'

import { useState } from 'react'
import type { Product } from '@/lib/types'
import { PRODUCTS, MODEL_COLORS } from '@/lib/data'

type Filter = 'All' | Product['model']
const FILTERS: Filter[] = ['All', 'Freemium', 'One-time', 'Subscription']

function ModuleIcon({ accent }: { accent: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="1"  y="1"  width="8" height="8" stroke="#2a2a2a" strokeWidth="1.5" />
      <rect x="11" y="1"  width="8" height="8" stroke="#2a2a2a" strokeWidth="1.5" />
      <rect x="1"  y="11" width="8" height="8" stroke="#2a2a2a" strokeWidth="1.5" />
      <rect x="11" y="11" width="8" height="8" stroke={accent}   strokeWidth="1.5" />
    </svg>
  )
}

function scrollToWaitlist(productCode: string) {
  const el = document.getElementById('waitlist')
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  // Signal the waitlist section to flash and show which product triggered it
  el.dispatchEvent(new CustomEvent('waitlist:focus', { detail: { productCode } }))
}

function ProductCard({ product }: { product: Product }) {
  const color = MODEL_COLORS[product.model]

  return (
    <div className="pcard">
      <div className="card-row">
        <span className="card-code">{product.codename}</span>
        {product.status === 'in-development' ? (
          <span className="card-status">
            <span className="pulse-dot" />
            In Development
          </span>
        ) : (
          <span className="card-status card-status--live">Live</span>
        )}
      </div>

      <div className="card-icon">
        <ModuleIcon accent={color} />
      </div>

      <div className="card-cat">{product.category}</div>

      <div className="card-name-text">
        {product.status === 'live' && product.name ? product.name : 'Unreleased'}
      </div>

      <div className="card-desc-text">{product.description}</div>

      <div className="card-foot">
        <span
          className="model-tag"
          style={{
            color,
            borderColor: `${color}4D`,
            background: `${color}0F`,
          }}
        >
          {product.model}
        </span>

        {product.status === 'in-development' ? (
          <button
            className="notify-btn"
            onClick={() => scrollToWaitlist(product.codename)}
            type="button"
            aria-label={`Get notified when ${product.codename} launches`}
          >
            Notify me →
          </button>
        ) : (
          <button className="notify-btn notify-btn--buy" type="button">
            Buy now →
          </button>
        )}
      </div>
    </div>
  )
}

export default function ProductGrid() {
  const [filter, setFilter] = useState<Filter>('All')

  const visible =
    filter === 'All' ? PRODUCTS : PRODUCTS.filter((p) => p.model === filter)

  const colCount = Math.min(visible.length, 3)

  return (
    <section className="products" id="products">
      <div className="sec-header">
        <div>
          <div className="section-tag">01 — Products</div>
          <h2 className="section-title">What we&apos;re building</h2>
        </div>
        <div className="filters">
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`filter-btn${filter === f ? ' active' : ''}`}
              onClick={() => setFilter(f)}
              type="button"
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="empty-state">
          No {filter} products in development yet.
        </div>
      ) : (
        <div
          className="card-grid"
          style={{ gridTemplateColumns: `repeat(${colCount}, 1fr)` }}
        >
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  )
}