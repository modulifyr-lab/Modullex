import Link from 'next/link'
import HeroStage from '@/components/HeroStage'

export default function Hero() {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-split">
          <div className="hero-left">
            <div className="hero-eyebrow">
              <span className="eyebrow-text">MODULLEX · BY MODULIFYR</span>
            </div>

            <h1 className="hero-headline">
              Software{' '}
              <span className="headline-amber">off the</span>{' '}
              <span className="headline-cyan">shelf.</span>
            </h1>

            <p className="hero-body">
              Desktop software for retail shops and growing teams. Try either product free
              for 14 days—after the trial, your records stay viewable, printable, and
              exportable in read-only mode until you activate a license.
            </p>

            <div className="hero-ctas">
              <Link href="/#products" className="btn-primary">
                Download free trial
              </Link>
              <Link href="/demos" className="btn-ghost">
                Compare products
              </Link>
            </div>

            <div className="hero-trust-grid">
              <div className="trust-cell">
                <div className="trust-title">14-day</div>
                <div className="trust-sub">Free trial included</div>
              </div>
              <div className="trust-cell">
                <div className="trust-title">Local</div>
                <div className="trust-sub">Runs offline on desktop</div>
              </div>
              <div className="trust-cell">
                <div className="trust-title">NPR + USD</div>
                <div className="trust-sub">One-time or subscription</div>
              </div>
            </div>
          </div>

          <HeroStage />
        </div>
      </div>
    </section>
  )
}
