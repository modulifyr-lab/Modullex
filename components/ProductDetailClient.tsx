'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Download, ArrowUpRight } from 'lucide-react'
import type { Product } from '@/lib/types'
import { MODEL_COLORS } from '@/lib/data'
import ProductPreview from '@/components/ProductPreview'
import CheckoutModal from '@/components/CheckoutModal'

type DetailTab = 'overview' | 'specs' | 'downloads' | 'faq'

const PAYMENT_RAILS = ['eSewa', 'Khalti', 'Fonepay', 'ConnectIPS', 'Card (USD)']

export default function ProductDetailClient({ product }: { product: Product }) {
  const [galleryIndex, setGalleryIndex] = useState(0)
  const [activeTab, setActiveTab] = useState<DetailTab>('overview')
  const [selectedTierId, setSelectedTierId] = useState(product.tiers[0]?.id ?? '')
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const color = MODEL_COLORS[product.pricingModel]
  const activeGallery =
    product.galleryImages[galleryIndex] ?? {
      label: product.name,
      src: product.previewImage,
      variant: product.previewVariant,
    }
  const selectedTier =
    product.tiers.find((t) => t.id === selectedTierId) ?? product.tiers[0]

  return (
    <div className="detail-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/products">Products</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)' }}>{product.name}</span>
        </nav>

        <div className="detail-layout">
          {/* ── Left Column (65%) ── */}
          <div>
            <div className="detail-header">
              <div className="detail-badges">
                <span
                  className={`pcard-status pcard-status--${product.status}`}
                  style={{ position: 'static' }}
                >
                  <span className="pulse-dot" aria-hidden="true" />
                  {product.status}
                </span>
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
                {product.platforms.map((platform) => (
                  <span key={platform} className="platform-pill">
                    {platform}
                  </span>
                ))}
                <span className="platform-pill">{product.version}</span>
              </div>

              <h1 className="detail-title">{product.name}</h1>
              <p className="detail-tagline">{product.tagline}</p>
            </div>

            {/* Screenshot / Preview Gallery */}
            <div className="gallery-main">
              <ProductPreview
                src={activeGallery.src}
                alt={`${product.name} — ${activeGallery.label}`}
                variant={activeGallery.variant}
                codename={product.codename}
                title={activeGallery.label}
              />
            </div>

            <div className="gallery-thumbs">
              {product.galleryImages.map((img, idx) => (
                <button
                  key={img.label}
                  type="button"
                  className={`gallery-thumb${galleryIndex === idx ? ' gallery-thumb--active' : ''}`}
                  onClick={() => setGalleryIndex(idx)}
                >
                  <div className="gallery-thumb-frame">
                    <ProductPreview
                      src={img.src}
                      alt={img.label}
                      variant={img.variant}
                      codename={product.codename}
                      title={img.label}
                    />
                  </div>
                  <span className="gallery-thumb-label">{img.label}</span>
                </button>
              ))}
            </div>

            {/* Feature Bento */}
            <div className="detail-highlights">
              {product.highlights.map((item) => (
                <div key={item.title} className="highlight-card">
                  <h2 className="highlight-title">{item.title}</h2>
                  <p className="highlight-desc">{item.description}</p>
                </div>
              ))}
            </div>

            {/* Tabbed Info */}
            <div className="detail-tabs-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'overview'}
                className={`detail-tab${activeTab === 'overview' ? ' detail-tab--active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                Overview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'specs'}
                className={`detail-tab${activeTab === 'specs' ? ' detail-tab--active' : ''}`}
                onClick={() => setActiveTab('specs')}
              >
                Specs &amp; Compatibility
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'downloads'}
                className={`detail-tab${activeTab === 'downloads' ? ' detail-tab--active' : ''}`}
                onClick={() => setActiveTab('downloads')}
              >
                Installers &amp; Changelog
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'faq'}
                className={`detail-tab${activeTab === 'faq' ? ' detail-tab--active' : ''}`}
                onClick={() => setActiveTab('faq')}
              >
                FAQ
              </button>
            </div>

            <div className="detail-tab-panel">
              {activeTab === 'overview' && (
                <div>
                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: '15px',
                      lineHeight: 1.75,
                    }}
                  >
                    {product.longDescription}
                  </p>
                  <div
                    style={{
                      marginTop: '20px',
                      display: 'flex',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <a
                      href={product.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost btn-sm"
                    >
                      GitHub Releases &amp; Docs
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                    <Link href="/account" className="btn-ghost btn-sm">
                      Already Purchased? Open Portal
                    </Link>
                  </div>
                </div>
              )}

              {activeTab === 'specs' && (
                <div className="specs-table">
                  {product.specs.map((spec) => (
                    <div key={spec.label} className="spec-row">
                      <span className="spec-label">{spec.label}</span>
                      <span className="spec-val">{spec.value}</span>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'downloads' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div className="portal-download-list">
                    {product.downloads.map((dl) => (
                      <div key={dl.fileName} className="portal-download-row">
                        <div>
                          <div className="portal-dl-os">
                            {dl.os} ·{' '}
                            <span style={{ color: 'var(--text-muted)' }}>{dl.size}</span>
                          </div>
                          <div className="portal-dl-file">{dl.fileName}</div>
                        </div>
                        {dl.downloadUrl && (
                          <a
                            href={dl.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost btn-sm"
                          >
                            <Download size={13} />
                            Release Asset ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="portal-changelog" style={{ marginTop: 0 }}>
                    {product.changelog.map((entry) => (
                      <div key={entry.version} className="portal-changelog-entry">
                        <div className="portal-changelog-head">
                          <strong>{entry.version}</strong>
                          <span>{entry.date}</span>
                        </div>
                        <ul className="portal-changelog-notes">
                          {entry.notes.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'faq' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {product.faq.map((entry) => (
                    <div key={entry.question}>
                      <h3
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '15px',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          marginBottom: '6px',
                        }}
                      >
                        {entry.question}
                      </h3>
                      <p
                        style={{
                          fontSize: '14px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.65,
                        }}
                      >
                        {entry.answer}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Right Sticky Sidebar (35%) ── */}
          <aside className="detail-sidebar" aria-label="License options">
            <div>
              <div className="section-tag" style={{ marginBottom: '4px' }}>
                Select License Tier
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Instant key delivery via email &amp; Modullex Portal.
              </p>
            </div>

            <div className="tier-list">
              {product.tiers.map((tier) => {
                const isSelected = selectedTier?.id === tier.id
                return (
                  <button
                    key={tier.id}
                    type="button"
                    className={`tier-card${isSelected ? ' tier-card--active' : ''}`}
                    onClick={() => setSelectedTierId(tier.id)}
                  >
                    <div className="tier-top">
                      <span className="tier-name">{tier.name}</span>
                      <span className="tier-price">{tier.price}</span>
                    </div>
                    <div className="tier-billing">
                      {tier.nprPrice ? `${tier.nprPrice} · ` : ''}
                      {tier.billingLabel}
                    </div>
                    <ul className="tier-features">
                      {tier.features.map((feat) => (
                        <li key={feat}>✓ {feat}</li>
                      ))}
                    </ul>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              className="btn-primary btn-block"
              onClick={() => setCheckoutOpen(true)}
            >
              {selectedTier?.ctaLabel ?? 'Continue'} →
            </button>

            <div className="sidebar-rails">
              <div className="payment-label">Supported Payment Rails</div>
              <div className="payment-badges">
                {PAYMENT_RAILS.map((rail) => (
                  <span key={rail} className="payment-badge">
                    {rail}
                  </span>
                ))}
              </div>
            </div>

            <Link href="/contact" className="sidebar-setup-link">
              Need custom installation or team onboarding? →
            </Link>
          </aside>
        </div>
      </div>

      {selectedTier && (
        <CheckoutModal
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          product={product}
          tier={selectedTier}
        />
      )}
    </div>
  )
}
