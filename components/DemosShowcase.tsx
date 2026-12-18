'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { PRODUCTS, MODEL_COLORS } from '@/lib/data'
import ProductPreview from '@/components/ProductPreview'

type DemoMode = 'interactive' | 'video'

export default function DemosShowcase() {
  const [selectedSlug, setSelectedSlug] = useState(PRODUCTS[0].slug)
  const [stepIndex, setStepIndex] = useState(0)
  const [mode, setMode] = useState<DemoMode>('interactive')
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const param = new URLSearchParams(window.location.search).get('product')
    if (param && PRODUCTS.some((p) => p.slug === param)) {
      setSelectedSlug(param)
      setStepIndex(0)
    }
  }, [])

  const currentProduct =
    PRODUCTS.find((p) => p.slug === selectedSlug) ?? PRODUCTS[0]
  const activeStep =
    currentProduct.demoSteps[stepIndex] ?? currentProduct.demoSteps[0]
  const accent = MODEL_COLORS[currentProduct.pricingModel]

  useEffect(() => {
    if (!playing || mode !== 'video') return
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % currentProduct.demoSteps.length)
    }, 3200)
    return () => clearInterval(timer)
  }, [playing, mode, currentProduct.demoSteps.length])

  function selectProduct(slug: string) {
    setSelectedSlug(slug)
    setStepIndex(0)
    setPlaying(false)
  }

  return (
    <section className="demos-section">
      <div className="container">
        <div className="demo-toolbar">
          <div className="filters" role="tablist" aria-label="Select product demo">
            {PRODUCTS.map((product) => (
              <button
                key={product.slug}
                type="button"
                role="tab"
                aria-selected={currentProduct.slug === product.slug}
                className={`filter-btn${currentProduct.slug === product.slug ? ' active' : ''}`}
                onClick={() => selectProduct(product.slug)}
              >
                {product.name}
              </button>
            ))}
          </div>

          <div className="filters" role="group" aria-label="Demo view mode">
            <button
              type="button"
              className={`filter-btn filter-btn--platform${mode === 'interactive' ? ' active' : ''}`}
              onClick={() => {
                setMode('interactive')
                setPlaying(false)
              }}
            >
              Interactive UI
            </button>
            <button
              type="button"
              className={`filter-btn filter-btn--platform${mode === 'video' ? ' active' : ''}`}
              onClick={() => {
                setMode('video')
                setPlaying(true)
              }}
            >
              Video Walkthrough
            </button>
          </div>
        </div>

        <div className="demo-showcase-grid">
          <div className="demo-player-card">
            <div className="stage-topbar">
              <div className="window-dots" aria-hidden="true">
                <span className="window-dot window-dot--red" />
                <span className="window-dot window-dot--amber" />
                <span className="window-dot window-dot--green" />
              </div>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: 'var(--text-secondary)',
                }}
              >
                {currentProduct.name} — {activeStep.title}
              </span>
            </div>

            <div className="demo-player-frame">
              {mode === 'video' && currentProduct.demoVideoUrl ? (
                <iframe
                  src={currentProduct.demoVideoUrl}
                  title={`${currentProduct.name} walkthrough video`}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <ProductPreview
                  alt={`${currentProduct.name} — ${activeStep.title}`}
                  variant={activeStep.variant}
                  codename={currentProduct.codename}
                  title={activeStep.title}
                  accentColor={accent}
                  interactive={mode === 'interactive'}
                />
              )}
            </div>

            {mode === 'video' && !currentProduct.demoVideoUrl && (
              <div className="video-scrubber-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => setPlaying((p) => !p)}
                  >
                    {playing ? <Pause size={13} /> : <Play size={13} />}
                    {playing ? 'Pause' : 'Play Walkthrough'}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => {
                      setStepIndex(0)
                      setPlaying(true)
                    }}
                    aria-label="Restart walkthrough"
                  >
                    <RotateCcw size={13} />
                  </button>
                </div>

                <div className="video-progress-track" aria-label="Walkthrough progress">
                  {currentProduct.demoSteps.map((step, idx) => (
                    <button
                      key={step.title}
                      type="button"
                      className={`video-progress-seg${idx <= stepIndex ? ' video-progress-seg--active' : ''}`}
                      onClick={() => setStepIndex(idx)}
                      aria-label={`Jump to ${step.title}`}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="demo-player-footer">
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '17px',
                    color: 'var(--text-primary)',
                  }}
                >
                  {currentProduct.name} · {currentProduct.version}
                </div>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    marginTop: '4px',
                  }}
                >
                  {currentProduct.demoSummary}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <Link
                  href={`/products/${currentProduct.slug}`}
                  className="btn-primary btn-sm"
                >
                  Open Product Page →
                </Link>
                <Link href="/contact" className="btn-ghost btn-sm">
                  Book Live Walkthrough
                </Link>
              </div>
            </div>
          </div>

          <div className="demo-steps-panel">
            <div className="section-tag">Walkthrough Steps</div>
            {currentProduct.demoSteps.map((step, idx) => (
              <button
                key={step.title}
                type="button"
                className={`demo-step-btn${stepIndex === idx ? ' demo-step-btn--active' : ''}`}
                onClick={() => setStepIndex(idx)}
              >
                <div className="demo-step-title">{step.title}</div>
                <div className="demo-step-caption">{step.caption}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
