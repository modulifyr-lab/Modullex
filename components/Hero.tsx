import Link from 'next/link'
import HeroStage from '@/components/HeroStage'

export default function Hero() {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-split">
          <div className="hero-left">
            <div className="hero-eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              <span className="eyebrow-text">
                MODULLEX · INDEPENDENT SOFTWARE STUDIO
              </span>
            </div>

            <h1 className="hero-headline">
              Software{' '}
              <span className="headline-amber">off the</span>{' '}
              <span className="headline-cyan">shelf.</span>
            </h1>

            <p className="hero-body">
              Modullex is the commercial software division of Modulifyr. Ready-to-deploy
              desktop software built in-house—transparent licensing, direct ownership,
              and zero agency timelines.
            </p>

            <div className="hero-ctas">
              <Link href="/products" className="btn-primary">
                Explore Products →
              </Link>
              <Link href="/account" className="btn-ghost">
                License Portal
              </Link>
            </div>

            <div className="hero-trust-grid">
              <div className="trust-cell">
                <div className="trust-title">Offline-First</div>
                <div className="trust-sub">Local SQLite &amp; Loopback</div>
              </div>
              <div className="trust-cell">
                <div className="trust-title">Desktop Ready</div>
                <div className="trust-sub">Windows · macOS · Linux</div>
              </div>
              <div className="trust-cell">
                <div className="trust-title">NPR + USD</div>
                <div className="trust-sub">Local &amp; Global Payments</div>
              </div>
            </div>
          </div>

          <HeroStage />
        </div>
      </div>
    </section>
  )
}
