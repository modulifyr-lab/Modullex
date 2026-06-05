import { PRODUCTS } from '@/lib/data'

export default function Hero() {
  const inDev  = PRODUCTS.filter((p) => p.status === 'in-development').length
  const live   = PRODUCTS.filter((p) => p.status === 'live').length
  const target = new Date().getFullYear()

  return (
    <section className="hero">
      <div className="hero-grid" />
      <div className="hero-glow-a" />
      <div className="hero-glow-b" />

      <div className="container">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <div className="eyebrow-line" />
            <span className="eyebrow-text">virtual.modulifyr.com</span>
          </div>

          <h1 className="hero-headline">
            Software
            <em className="headline-em">
              off the <span className="headline-sub-em">shelf.</span>
            </em>
          </h1>

          <div className="hero-rule" />

          <p className="hero-body">
            Modulifyr Virtual is the consumer arm of Modulifyr. We build opinionated
            software products internally and sell them directly to end users — no client
            work, no custom specifications. Products ship when they&apos;re ready.
            Pricing varies by model.
          </p>

          <div className="hero-stats">
            <div className="stat-item">
              <div className="stat-num" style={{ color: 'var(--amber)' }}>
                {inDev}
              </div>
              <div className="stat-lbl">In Development</div>
            </div>
            <div className="stat-item">
              <div className="stat-num">{live}</div>
              <div className="stat-lbl">Live Products</div>
            </div>
            <div className="stat-item">
              <div className="stat-num" style={{ color: 'var(--cyan)' }}>
                {target}
              </div>
              <div className="stat-lbl">First Release Target</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
