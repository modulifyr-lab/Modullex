'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import type { Product } from '@/lib/types'
import { PRODUCTS } from '@/lib/data'
import { getStartingPriceSummary } from '@/lib/pricing'
import ProductPreview from '@/components/ProductPreview'
import { useCurrency } from '@/components/CurrencyProvider'

const CATEGORY_FILTERS = [
  'All',
  'Retail POS & Shop Billing',
  'Desktop ERP & Operations',
] as const
type CategoryFilter = (typeof CATEGORY_FILTERS)[number]

function ProductCard({ product }: { product: Product }) {
  const { formatAmount } = useCurrency()
  const summary = getStartingPriceSummary(product.slug)
  const displayPrice = formatAmount(summary.npr, summary.usd)

  return (
    <article className="pcard">
      <Link href={`/products/${product.slug}`} className="pcard-preview">
        <div className="pcard-preview-inner">
          <ProductPreview
            src={product.previewImage || undefined}
            alt={`${product.name} screenshot`}
            title={product.name}
          />
        </div>
      </Link>

      <div className="pcard-body">
        <div className="pcard-meta-line">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>{product.platforms.join(' / ')}</span>
          {product.status === 'beta' && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: 'var(--accent-amber)' }}>Beta</span>
            </>
          )}
        </div>

        <h3 className="card-name-text">
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="card-desc-text">{product.shortSummary}</p>
      </div>

      <div className="card-foot">
        <div className="card-price-stack">
          <span className="card-price-val">From {displayPrice}</span>
          <span className="card-code">{summary.suffix}</span>
        </div>

        <div className="card-actions">
          <Link href={`/products/${product.slug}#downloads`} className="btn-primary btn-sm">
            Download free trial
          </Link>
          <Link href={`/products/${product.slug}`} className="btn-ghost btn-sm">
            Details
          </Link>
        </div>
      </div>
    </article>
  )
}

export default function ProductGrid() {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All')
  const [query, setQuery] = useState('')

  const normalizedQuery = query.trim().toLowerCase()

  const visible = PRODUCTS.filter((product) => {
    const matchesCategory =
      categoryFilter === 'All' || product.category === categoryFilter
    const matchesQuery =
      !normalizedQuery ||
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.category.toLowerCase().includes(normalizedQuery) ||
      product.shortSummary.toLowerCase().includes(normalizedQuery)

    return matchesCategory && matchesQuery
  })

  const gridClass =
    visible.length === 1 ? 'card-grid card-grid--1' : 'card-grid card-grid--2'

  return (
    <section className="products" id="products">
      <div className="container">
        <div className="sec-header">
          <div>
            <div className="section-tag">01 — Catalog</div>
            <h2 className="section-title">Desktop software</h2>
          </div>

          <div className="filters" role="group" aria-label="Filter by product category">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-btn${categoryFilter === cat ? ' active' : ''}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="catalog-toolbar">
          <div className="catalog-search-wrap">
            <Search size={15} className="catalog-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="catalog-search"
              placeholder="Search ERP, BOM, POS, Khata, barcodes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search software catalog"
            />
          </div>

          <div className="catalog-filter-groups">
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: 'var(--text-muted)',
              }}
            >
              Showing {visible.length} of {PRODUCTS.length} products
            </span>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="empty-state">
            No software matched your search.{' '}
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ marginLeft: '10px' }}
              onClick={() => {
                setCategoryFilter('All')
                setQuery('')
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className={gridClass}>
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}