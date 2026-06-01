'use client'

import { useState } from 'react'
import type { Product } from '@/lib/types'
import { PRODUCTS, MODEL_COLORS } from '@/lib/data'

type Filter = 'All' | Product['model']
const FILTERS: Filter[] = ['All', 'Freemium', 'One-time', 'Subscription']

function formatPrice(product: Product): string {
  const p = product.pricing
  if (!p) return ''
  if (product.model === 'One-time'    && p.oneTime)  return `$${p.oneTime}`
  if (product.model === 'Subscription' && p.monthly) return `$${p.monthly}/mo`
  if (product.model === 'Freemium')                  return 'Free'
  return ''
}

async function openPaddleCheckout(priceId: string) {
  // Dynamically import so Paddle.js is never bundled server-side
  const { getPaddle } = await import('@/lib/paddle.client')
  const paddle = await getPaddle()
  paddle?.Checkout.open({
    items: [{ priceId, quantity: 1 }],
  })
}

function scrollToWaitlist(productCode: string) {
  const el = document.getElementById('waitlist')
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.dispatchEvent(
    new CustomEvent('waitlist:focus', { detail: { productCode } })
  )
}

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

function ProductCard({ product }: { product: Product }) {
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const color    = MODEL_COLORS[product.model]
  const isLive   = product.status === 'live'
  const price    = formatPrice(product)
  const hasFree  = product.pricing?.freeForever

  async function handleBuy() {
    if (!product.paddlePriceId) return
    setCheckoutLoading(true)
    try {
      await openPaddleCheckout(product.paddlePriceId)
    } finally {
      setCheckoutLoading(false)
    }
  }

  return (
    <div className={`pcard${isLive ? ' pcard--live' : ''}`}>

      {/* Top row: codename + status */}
      <div className="card-row">
        <span className="card-code">{product.codename}</span>
        {isLive ? (
          <span className="card-status card-status--live">
            <span className="pulse-dot pulse-dot--green" />Live
          </span>
        ) : (
          <span className="card-status">
            <span className="pulse-dot" />In Development
          </span>
        )}
      </div>

      {/* Icon */}
      <div className="card-icon">
        <ModuleIcon accent={color} />
      </div>

      {/* Meta */}
      <div className="card-cat">{product.category}</div>
      <div className="card-name-text">
        {isLive && product.name ? product.name : 'Unreleased'}
      </div>
      <div className="card-desc-text">{product.description}</div>

      {/* Footer: model tag + action */}
      <div className="card-foot">
        <span
          className="model-tag"
          style={{ color, borderColor: `${color}4D`, background: `${color}0F` }}
        >
          {product.model}
        </span>

        {isLive && product.paddlePriceId ? (
          /* ── Live: price + Paddle checkout ── */
          <div className="card-buy-group">
            {hasFree && (
              <span className="card-price-free">Free tier available</span>
            )}
            {price && <span className="card-price">{price}</span>}
            <button
              className="card-buy-btn"
              onClick={handleBuy}
              disabled={checkoutLoading}
              type="button"
            >
              {checkoutLoading ? 'Loading…' : 'Buy now →'}
            </button>
          </div>
        ) : isLive ? (
          <span className="card-coming-soon">Coming soon</span>
        ) : (
          /* ── In development: estimated price + notify ── */
          <div className="card-buy-group">
            {price && (
              <span className="card-price-preview">{price} est.</span>
            )}
            <button
              className="notify-btn"
              onClick={() => scrollToWaitlist(product.codename)}
              type="button"
              aria-label={`Get notified when ${product.codename} launches`}
            >
              Notify me →
            </button>
          </div>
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
    <section className="products">
      <div className="container">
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
          <div className="empty-state">No {filter} products yet.</div>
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
      </div>
    </section>
  )
}