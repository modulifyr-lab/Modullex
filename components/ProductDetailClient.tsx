'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Download, Maximize2, ChevronLeft, ChevronRight, X, ShieldCheck, Play } from 'lucide-react'
import type { NprGatewayConfig, TaxConfig } from '@/lib/config'
import {
  computeExpectedPrice,
  formatBillingSuffix,
  formatMoney,
  getPlansForProduct,
  type BillingInterval,
} from '@/lib/pricing'
import type { ProductReleaseInfo } from '@/lib/releases'
import type { Product } from '@/lib/types'
import ProductPreview from '@/components/ProductPreview'
import OrderDrawer from '@/components/OrderDrawer'
import SecurityNote from '@/components/SecurityNote'
import { useCurrency } from '@/components/CurrencyProvider'

type DetailTab = 'overview' | 'specs' | 'downloads' | 'faq'

export function ChecksumToggle({ sha256 }: { sha256: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ marginTop: '6px' }}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          fontSize: '12px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
          textDecoration: 'underline',
          cursor: 'pointer',
        }}
      >
        {open ? 'Hide checksum' : 'Show checksum'}
      </button>
      {open && (
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--text-muted)',
            marginTop: '4px',
            wordBreak: 'break-all',
          }}
        >
          SHA-256: {sha256}
        </div>
      )}
    </div>
  )
}

interface ProductDetailClientProps {
  product: Product
  initialRelease: ProductReleaseInfo | null
  initialReleases?: ProductReleaseInfo[]
  initialDatabaseConfigured: boolean
  initialFoundingEnabled: boolean
  initialFoundingRemaining: number
  initialNprGateways: NprGatewayConfig[]
  initialPaddlePrices: Record<string, string | null>
  initialPaddleConfigured: boolean
  initialTax: TaxConfig
}

export default function ProductDetailClient({
  product,
  initialRelease,
  initialReleases,
  initialDatabaseConfigured,
  initialFoundingEnabled,
  initialFoundingRemaining,
  initialNprGateways,
  initialPaddlePrices,
  initialPaddleConfigured,
  initialTax,
}: ProductDetailClientProps) {
  const { currency } = useCurrency()
  const plans = getPlansForProduct(product.slug)

  const [galleryIndex, setGalleryIndex] = useState(0)
  const [videoSelected, setVideoSelected] = useState(Boolean(product.video))
  const [failedSrcs, setFailedSrcs] = useState<string[]>([])
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<DetailTab>('overview')
  const [selectedPlanCode, setSelectedPlanCode] = useState(plans[0].planCode)
  const [billingInterval, setBillingInterval] = useState<BillingInterval>(
    product.billingModel === 'subscription' ? 'month' : 'one_time'
  )
  const [drawerOpen, setDrawerOpen] = useState(false)

  const [releases, setReleases] = useState<ProductReleaseInfo[]>(
    initialReleases && initialReleases.length > 0
      ? initialReleases
      : initialRelease
        ? [initialRelease]
        : []
  )
  const releaseInfo = releases[0] ?? null
  const olderReleases = releases.slice(1)
  const [databaseConfigured, setDatabaseConfigured] = useState(initialDatabaseConfigured)
  const [foundingEnabled, setFoundingEnabled] = useState(initialFoundingEnabled)
  const [foundingRemaining, setFoundingRemaining] = useState(initialFoundingRemaining)
  const [nprGateways, setNprGateways] = useState(initialNprGateways)
  const [paddlePrices, setPaddlePrices] = useState(initialPaddlePrices)
  const [paddleConfigured, setPaddleConfigured] = useState(initialPaddleConfigured)
  const [tax, setTax] = useState(initialTax)

  // Refresh dynamic pricing (e.g. founding remaining count) on mount
  useEffect(() => {
    let active = true
    fetch('/api/pricing')
      .then((res) => (res.status === 503 ? { __unavailable: true } : res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return
        if (data.__unavailable) {
          setDatabaseConfigured(false)
          setFoundingEnabled(false)
          setFoundingRemaining(0)
          return
        }
        if (typeof data.databaseConfigured === 'boolean') {
          setDatabaseConfigured(data.databaseConfigured)
        }
        setFoundingEnabled(Boolean(data.foundingEnabled))
        setFoundingRemaining(Number(data.foundingRemaining ?? 0))
        if (Array.isArray(data.nprGateways)) setNprGateways(data.nprGateways)
        if (data.paddlePrices) setPaddlePrices(data.paddlePrices)
        if (typeof data.paddleConfigured === 'boolean') setPaddleConfigured(data.paddleConfigured)
        if (data.tax) setTax(data.tax)
      })
      .catch(() => undefined)

    fetch('/api/releases')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return
        const list = data.releases?.[product.slug]
        if (Array.isArray(list)) {
          setReleases(list)
          return
        }
        const rel = data.products?.[product.slug] ?? null
        setReleases(rel ? [rel] : [])
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [product.slug])

  const selectedPlan = plans.find((p) => p.planCode === selectedPlanCode) ?? plans[0]

  const nprComputed = computeExpectedPrice({
    productSlug: product.slug,
    planCode: selectedPlan.planCode,
    interval: billingInterval,
    currency: 'NPR',
    foundingRemaining: foundingEnabled ? foundingRemaining : 0,
  })
  const usdComputed = computeExpectedPrice({
    productSlug: product.slug,
    planCode: selectedPlan.planCode,
    interval: billingInterval,
    currency: 'USD',
    foundingRemaining: 0,
  })

  const activeAmountNpr = nprComputed?.amount ?? 0
  const activeAmountUsd = usdComputed?.amount ?? 0
  const isFoundingNpr = Boolean(nprComputed?.isFounding)
  const billingSuffix = formatBillingSuffix(selectedPlan.model, billingInterval)
  const paddleKey = `${product.slug}:${selectedPlan.planCode}:${billingInterval}`
  const paddlePriceId = paddlePrices[paddleKey] ?? null
  const buyDisabled =
    !databaseConfigured || (currency === 'USD' && !(paddleConfigured && paddlePriceId))
  const buyLabel = buyDisabled
    ? 'Orders opening soon'
    : `Buy (${formatMoney(
        currency === 'USD' ? activeAmountUsd : activeAmountNpr,
        currency
      )} ${billingSuffix})`

  const availableGallery = product.galleryImages.filter(
    (img) => !failedSrcs.includes(img.src)
  )
  const safeIndex = galleryIndex < availableGallery.length ? galleryIndex : 0
  const activeGallery = availableGallery[safeIndex] ?? null
  const showVideo = Boolean(product.video) && videoSelected
  const thumbCount = availableGallery.length + (product.video ? 1 : 0)

  useEffect(() => {
    if (!lightboxOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setLightboxOpen(false)
      if (e.key === 'ArrowRight' && availableGallery.length > 1) {
        setGalleryIndex((i) => (i + 1) % availableGallery.length)
      }
      if (e.key === 'ArrowLeft' && availableGallery.length > 1) {
        setGalleryIndex((i) => (i - 1 + availableGallery.length) % availableGallery.length)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxOpen, availableGallery.length])

  function markFailed(src: string) {
    setFailedSrcs((prev) => (prev.includes(src) ? prev : [...prev, src]))
  }

  function jumpToDownloads() {
    setActiveTab('downloads')
    const el = document.getElementById('downloads')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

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
              <div className="pcard-meta-line" style={{ marginBottom: '10px' }}>
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{product.platformSummary}</span>
                {releaseInfo?.version && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{releaseInfo.version}</span>
                  </>
                )}
                {product.status === 'beta' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span style={{ color: 'var(--accent-amber)', fontWeight: 600 }}>Beta</span>
                  </>
                )}
              </div>

              <h1 className="detail-title">{product.name}</h1>
              <p className="detail-tagline">{product.shortSummary}</p>

              {product.status === 'beta' && (
                <div
                  style={{
                    marginTop: '14px',
                    padding: '12px 14px',
                    border: '1px solid var(--accent-amber)',
                    background: 'var(--surface-2)',
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.55,
                  }}
                >
                  <strong style={{ color: 'var(--accent-amber)' }}>Beta status:</strong>{' '}
                  The Planning Bord is currently in beta. Test it with the 14-day free
                  trial on your own workflow before purchasing a subscription.
                </div>
              )}
            </div>

            {/* Screenshot Gallery + Lightbox Trigger */}
            <div className="gallery-main gallery-main--interactive">
              {showVideo && product.video ? (
                <video
                  className="preview-video"
                  src={product.video.src}
                  poster={product.video.poster}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={`${product.name} promo video`}
                />
              ) : (
                <ProductPreview
                  src={activeGallery?.src}
                  alt={activeGallery ? `${product.name} — ${activeGallery.label}` : product.name}
                  title={activeGallery?.label ?? product.name}
                  onLoadError={activeGallery ? () => markFailed(activeGallery.src) : undefined}
                />
              )}
              {!showVideo && activeGallery && (
                <button
                  type="button"
                  className="gallery-zoom-btn"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Expand ${activeGallery.label} screenshot`}
                >
                  <Maximize2 size={14} aria-hidden="true" />
                  Zoom Screenshot
                </button>
              )}
            </div>

            {thumbCount > 1 && (
              <div className="gallery-thumbs">
                {product.video && (
                  <button
                    type="button"
                    className={`gallery-thumb${showVideo ? ' gallery-thumb--active' : ''}`}
                    onClick={() => setVideoSelected(true)}
                    aria-pressed={showVideo}
                  >
                    <div className="gallery-thumb-frame gallery-thumb-frame--video">
                      <ProductPreview src={product.video.poster} alt="" title="Video" />
                      <Play size={20} className="gallery-thumb-play" aria-hidden="true" />
                    </div>
                    <span className="gallery-thumb-label">Watch the video</span>
                  </button>
                )}
                {availableGallery.map((img, idx) => (
                  <button
                    key={img.src}
                    type="button"
                    className={`gallery-thumb${!showVideo && safeIndex === idx ? ' gallery-thumb--active' : ''}`}
                    onClick={() => {
                      setGalleryIndex(idx)
                      setVideoSelected(false)
                    }}
                    aria-pressed={!showVideo && safeIndex === idx}
                  >
                    <div className="gallery-thumb-frame">
                      <ProductPreview
                        src={img.src}
                        alt={img.label}
                        title={img.label}
                        onLoadError={() => markFailed(img.src)}
                      />
                    </div>
                    <span className="gallery-thumb-label">{img.label}</span>
                  </button>
                ))}
              </div>
            )}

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
            <div className="detail-tabs-bar" id="downloads" role="tablist">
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
                Specs
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'downloads'}
                className={`detail-tab${activeTab === 'downloads' ? ' detail-tab--active' : ''}`}
                onClick={() => setActiveTab('downloads')}
              >
                Downloads &amp; Trial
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
                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: '14px',
                      lineHeight: 1.7,
                      marginTop: '14px',
                    }}
                  >
                    {product.trialNote}
                  </p>
                  <div
                    style={{
                      marginTop: '20px',
                      display: 'flex',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button type="button" className="btn-primary btn-sm" onClick={jumpToDownloads}>
                      <Download size={14} aria-hidden="true" />
                      Download free trial
                    </button>
                    <Link href="/account" className="btn-ghost btn-sm">
                      Manage license in My Account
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
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                    {product.trialNote}
                  </p>

                  {releaseInfo && releaseInfo.artifacts.length > 0 ? (
                    <>
                      <div className="portal-download-list">
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          Current release: {releaseInfo.version}
                          {releaseInfo.releasedAt ? ` · ${releaseInfo.releasedAt}` : ''}
                        </div>
                        {releaseInfo.artifacts.map((artifact) => (
                          <div key={artifact.fileName} className="portal-download-row">
                            <div style={{ minWidth: 0 }}>
                              <div className="portal-dl-os">
                                {artifact.os}
                                {artifact.arch ? ` (${artifact.arch})` : ''}
                                {artifact.sizeLabel ? (
                                  <span style={{ color: 'var(--text-muted)' }}>
                                    {' '}
                                    · {artifact.sizeLabel}
                                  </span>
                                ) : null}
                              </div>
                              <div className="portal-dl-file">{artifact.fileName}</div>
                              {artifact.sha256 && <ChecksumToggle sha256={artifact.sha256} />}
                              {artifact.notes && (
                                <p
                                  style={{
                                    fontSize: '12px',
                                    color: 'var(--text-secondary)',
                                    marginTop: '4px',
                                  }}
                                >
                                  {artifact.notes}
                                </p>
                              )}
                            </div>
                            <a
                              href={artifact.url}
                              className="btn-primary btn-sm"
                              rel="noopener noreferrer"
                            >
                              <Download size={13} />
                              Download free trial
                            </a>
                          </div>
                        ))}
                      </div>

                      {olderReleases.length > 0 && (
                        <div className="portal-download-list" style={{ marginTop: '6px' }}>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            Older versions
                          </div>
                          {olderReleases.map((oldRelease) => (
                            <div
                              key={oldRelease.tagName}
                              style={{
                                border: '1px solid var(--border-subtle)',
                                background: 'var(--surface-2)',
                                padding: '14px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'flex-start',
                                  flexWrap: 'wrap',
                                  gap: '8px',
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: '13px',
                                    fontFamily: 'var(--font-mono)',
                                    color: 'var(--text-primary)',
                                    fontWeight: 600,
                                  }}
                                >
                                  {oldRelease.version}
                                  {oldRelease.releasedAt ? (
                                    <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                                      {' '}
                                      · {oldRelease.releasedAt}
                                    </span>
                                  ) : null}
                                </div>
                                <p
                                  style={{
                                    fontSize: '12px',
                                    color: 'var(--accent-amber)',
                                    margin: 0,
                                    lineHeight: 1.45,
                                  }}
                                >
                                  Back up your data first. An older version may not open data saved by a newer one.
                                </p>
                              </div>
                              {oldRelease.artifacts.map((artifact) => (
                                <div key={`${oldRelease.tagName}-${artifact.fileName}`} className="portal-download-row">
                                  <div style={{ minWidth: 0 }}>
                                    <div className="portal-dl-os">
                                      {artifact.os}
                                      {artifact.arch ? ` (${artifact.arch})` : ''}
                                      {artifact.sizeLabel ? (
                                        <span style={{ color: 'var(--text-muted)' }}>
                                          {' '}
                                          · {artifact.sizeLabel}
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="portal-dl-file">{artifact.fileName}</div>
                                    {artifact.sha256 && <ChecksumToggle sha256={artifact.sha256} />}
                                  </div>
                                  <a
                                    href={artifact.url}
                                    className="btn-ghost btn-sm"
                                    rel="noopener noreferrer"
                                  >
                                    <Download size={13} />
                                    Download
                                  </a>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div
                      style={{
                        padding: '18px',
                        border: '1px solid var(--border-subtle)',
                        background: 'var(--surface-2)',
                        fontSize: '13px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.6,
                      }}
                    >
                      Installer downloads are not published yet. Check back once a
                      release is published.
                    </div>
                  )}

                  <SecurityNote />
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
                {product.billingModel === 'one-time'
                  ? 'One-Time License'
                  : 'Subscription Plan'}
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {product.billingModel === 'one-time'
                  ? 'Perpetual use of your installed version plus 12 months of updates (renewable).'
                  : 'Active editing while paid. Annual billing equals 10 months. Read-only after expiry.'}
              </p>
            </div>

            {product.billingModel === 'subscription' && (
              <div className="modal-rail-tabs" role="group" aria-label="Billing interval">
                <button
                  type="button"
                  className={`modal-rail-tab${billingInterval === 'month' ? ' modal-rail-tab--active' : ''}`}
                  onClick={() => setBillingInterval('month')}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  className={`modal-rail-tab${billingInterval === 'year' ? ' modal-rail-tab--active' : ''}`}
                  onClick={() => setBillingInterval('year')}
                >
                  Yearly (10 mo)
                </button>
              </div>
            )}

            {databaseConfigured &&
              product.slug === 'stockbill' &&
              foundingEnabled &&
              foundingRemaining > 0 &&
              currency === 'NPR' && (
              <div
                style={{
                  padding: '10px 12px',
                  border: '1px solid var(--accent-amber)',
                  background: 'var(--surface-2)',
                  fontSize: '12px',
                  color: 'var(--accent-amber)',
                }}
              >
                Founding NPR pricing active — {foundingRemaining} spots remaining
              </div>
            )}

            <div className="tier-list">
              {plans.map((plan) => {
                const isSelected = selectedPlan.planCode === plan.planCode
                const npr = computeExpectedPrice({
                  productSlug: product.slug,
                  planCode: plan.planCode,
                  interval: billingInterval,
                  currency: 'NPR',
                  foundingRemaining: foundingEnabled ? foundingRemaining : 0,
                })
                const usd = computeExpectedPrice({
                  productSlug: product.slug,
                  planCode: plan.planCode,
                  interval: billingInterval,
                  currency: 'USD',
                  foundingRemaining: 0,
                })
                const displayAmt =
                  currency === 'USD'
                    ? formatMoney(usd?.amount ?? 0, 'USD')
                    : formatMoney(npr?.amount ?? 0, 'NPR')
                const showRegularStrike =
                  currency === 'NPR' && npr?.isFounding && npr.regularAmount

                return (
                  <button
                    key={plan.planCode}
                    type="button"
                    className={`tier-card${isSelected ? ' tier-card--active' : ''}`}
                    onClick={() => setSelectedPlanCode(plan.planCode)}
                  >
                    <div className="tier-top">
                      <span className="tier-name">{plan.name}</span>
                      <span className="tier-price">
                        {showRegularStrike ? (
                          <span
                            style={{
                              textDecoration: 'line-through',
                              color: 'var(--text-muted)',
                              fontSize: '12px',
                              marginRight: '6px',
                            }}
                          >
                            {formatMoney(npr.regularAmount!, 'NPR')}
                          </span>
                        ) : null}
                        {displayAmt}
                      </span>
                    </div>
                    <div className="tier-billing">
                      {formatBillingSuffix(plan.model, billingInterval)} · {plan.seats}{' '}
                      {plan.seats === 1 ? 'computer' : 'computers'}
                    </div>
                    <ul className="tier-features">
                      {plan.features.map((feat) => (
                        <li key={feat}>✓ {feat}</li>
                      ))}
                    </ul>
                  </button>
                )
              })}
            </div>

            <div className="sidebar-cta-stack">
              <button
                type="button"
                className="btn-primary btn-block"
                onClick={jumpToDownloads}
              >
                <Download size={15} aria-hidden="true" />
                Download free trial
              </button>
              <button
                type="button"
                className="btn-ghost btn-block"
                disabled={buyDisabled}
                onClick={() => {
                  if (!buyDisabled) setDrawerOpen(true)
                }}
              >
                {buyLabel}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '8px',
                fontSize: '12px',
                color: 'var(--text-muted)',
                lineHeight: 1.5,
              }}
            >
              <ShieldCheck size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{tax.label}</span>
            </div>

            <Link href="/terms#licensing" className="sidebar-setup-link">
              Read licensing &amp; refund policy →
            </Link>
          </aside>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && activeGallery && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeGallery.label}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false)
          }}
        >
          <div className="lightbox-card">
            <div className="lightbox-head">
              <div>
                <div className="section-tag" style={{ marginBottom: '2px' }}>
                  {product.name} · Screenshot {safeIndex + 1} of {availableGallery.length}
                </div>
                <div className="lightbox-title">{activeGallery.label}</div>
              </div>
              <button
                type="button"
                className="theme-toggle"
                aria-label="Close screenshot viewer"
                onClick={() => setLightboxOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="lightbox-stage">
              <img
                src={activeGallery.src}
                alt={`${product.name} — ${activeGallery.label}`}
                referrerPolicy="no-referrer"
                className="lightbox-img"
              />
            </div>

            {availableGallery.length > 1 && (
              <div className="lightbox-nav">
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() =>
                    setGalleryIndex(
                      (safeIndex - 1 + availableGallery.length) % availableGallery.length
                    )
                  }
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() => setGalleryIndex((safeIndex + 1) % availableGallery.length)}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <OrderDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        product={product}
        plan={selectedPlan}
        interval={billingInterval}
        amountNpr={activeAmountNpr}
        amountUsd={activeAmountUsd}
        isFoundingNpr={isFoundingNpr}
        paddlePriceId={paddlePriceId}
        paddleConfigured={paddleConfigured}
        nprGateways={nprGateways}
        tax={tax}
      />
    </div>
  )
}
