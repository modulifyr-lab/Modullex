'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import type { Platform, PricingModel, Product } from '@/lib/types'
import { PRODUCTS, MODEL_COLORS } from '@/lib/data'
import ProductPreview from '@/components/ProductPreview'

type ModelFilter = 'All' | PricingModel
type PlatformFilter = 'All' | Platform

const MODEL_FILTERS: ModelFilter[] = ['All', 'Freemium', 'One-time', 'Subscription']
const PLATFORM_FILTERS: PlatformFilter[] = ['All', 'Desktop', 'Web', 'Mobile']

function statusLabel(status: Product['status']): string {
  if (status === 'available') return 'Available'
  if (status === 'beta') return 'Beta'
  return 'Upcoming'
}

function ProductCard({ product }: { product: Product }) {
  const color = MODEL_COLORS[product.pricingModel]

  return (
    <article className="pcard">
      <Link href={`/products/${product.slug}`} className="pcard-preview">
        <div className="pcard-preview-inner">
          <ProductPreview
            src={product.previewImage}
            alt={`${product.name} preview`}
            variant={product.previewVariant}
            codename={product.codename}
            title={product.name}
            accentColor={color}
          />
        </div>

        <span className={`pcard-status pcard-status--${product.status}`}>
          <span className="pulse-dot" aria-hidden="true" />
          {statusLabel(product.status)}
        </span>

        <div className="pcard-platforms">
          {product.platforms.map((platform) => (
            <span key={platform} className="pcard-platform-badge">
              {platform}
            </span>
          ))}
        </div>
      </Link>

      <div className="pcard-body">
        <div className="pcard-meta-row">
          <span className="card-cat">{product.category}</span>
          <span className="card-code">
            {product.codename} · {product.version}
          </span>
        </div>

        <h3 className="card-name-text">
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="card-desc-text">{product.description}</p>
      </div>

      <div className="card-foot">
        <div className="card-price-stack">
          <span
            className="model-tag"
            style={{
              color,
              borderColor: `${color}4D`,
              background: `${color}14`,
            }}
          >
            {product.pricingModel}
          </span>
          <span className="card-price-val">{product.startingPrice}</span>
        </div>

        <div className="card-actions">
          <Link href={`/demos?product=${product.slug}`} className="btn-ghost btn-sm">
            Demo
          </Link>
          <Link href={`/products/${product.slug}`} className="btn-primary btn-sm">
            View Details →
          </Link>
        </div>
      </div>
    </article>
  )
}

export default function ProductGrid() {
  const [modelFilter, setModelFilter] = useState<ModelFilter>('All')
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('All')
  const [query, setQuery] = useState('')

  const normalizedQuery = query.trim().toLowerCase()

  const visible = PRODUCTS.filter((product) => {
    const matchesModel =
      modelFilter === 'All' || product.pricingModel === modelFilter
    const matchesPlatform =
      platformFilter === 'All' || product.platforms.includes(platformFilter)
    const matchesQuery =
      !normalizedQuery ||
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.category.toLowerCase().includes(normalizedQuery) ||
      product.description.toLowerCase().includes(normalizedQuery) ||
      product.codename.toLowerCase().includes(normalizedQuery)

    return matchesModel && matchesPlatform && matchesQuery
  })

  const gridClass =
    visible.length === 1
      ? 'card-grid card-grid--1'
      : visible.length === 2
        ? 'card-grid card-grid--2'
        : 'card-grid card-grid--3'

  return (
    <section className="products" id="products">
      <div className="container">
        <div className="sec-header">
          <div>
            <div className="section-tag">01 — Catalog</div>
            <h2 className="section-title">Software ready for deployment</h2>
          </div>

          <div className="filters" role="group" aria-label="Filter by pricing model">
            {MODEL_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`filter-btn${modelFilter === f ? ' active' : ''}`}
                onClick={() => setModelFilter(f)}
              >
                {f}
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
              placeholder="Search software..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search software catalog"
            />
          </div>

          <div className="catalog-filter-groups">
            <div className="filters" role="group" aria-label="Filter by platform">
              {PLATFORM_FILTERS.map((platform) => (
                <button
                  key={platform}
                  type="button"
                  className={`filter-btn filter-btn--platform${platformFilter === platform ? ' active' : ''}`}
                  onClick={() => setPlatformFilter(platform)}
                >
                  {platform}
                </button>
              ))}
            </div>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="empty-state">
            No software matched your current filters.{' '}
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ marginLeft: '10px' }}
              onClick={() => {
                setModelFilter('All')
                setPlatformFilter('All')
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