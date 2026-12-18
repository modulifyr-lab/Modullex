export default function HighlightsBento() {
  return (
    <section className="bento-section">
      <div className="container">
        <div className="section-tag">Storefront Architecture</div>
        <h2 className="section-title">Software built to ship, own, and run</h2>

        <div className="bento-grid">
          <div className="bento-card bento-card--wide">
            <div className="bento-kicker">Workflow · 3 Steps</div>
            <h3 className="bento-title">How Modullex Works</h3>
            <p className="bento-desc">
              No discovery calls, no multi-week proposals. Inspect the product live,
              select the license model that matches your team, and deploy immediately.
            </p>
            <div className="flow-steps">
              <div className="flow-step">
                <div className="flow-step-num">01 · PICK SOFTWARE</div>
                <div className="flow-step-label">Inspect &amp; Demo</div>
                <div className="flow-step-note">Review specs, OS targets, and live UI previews.</div>
              </div>
              <div className="flow-step">
                <div className="flow-step-num">02 · CHOOSE LICENSE</div>
                <div className="flow-step-label">Pay in NPR or USD</div>
                <div className="flow-step-note">One-time ownership, Freemium, or transparent plan.</div>
              </div>
              <div className="flow-step">
                <div className="flow-step-num">03 · INSTANT ACCESS</div>
                <div className="flow-step-label">Activate &amp; Deploy</div>
                <div className="flow-step-note">Receive license keys immediately via email &amp; portal.</div>
              </div>
            </div>
          </div>

          <div className="bento-card">
            <div className="bento-kicker">01 · Clarity</div>
            <h3 className="bento-title">Transparent Pricing</h3>
            <p className="bento-desc">
              One-time, Freemium, or Subscription clearly labeled upfront—no hidden per-seat
              surprises or forced enterprise quotes.
            </p>
          </div>

          <div className="bento-card">
            <div className="bento-kicker">02 · Portability</div>
            <h3 className="bento-title">Built to Run Anywhere</h3>
            <p className="bento-desc">
              Desktop-first binaries, offline-capable vaults, and responsive web companions
              with zero vendor lock-in.
            </p>
          </div>

          <div className="bento-card bento-card--wide" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div className="bento-kicker">03 · Engineering Backing</div>
            <h3 className="bento-title">Backed by Modulifyr</h3>
            <p className="bento-desc">
              Every product is built, maintained, and supported directly by Modulifyr engineers—with
              clear technical documentation, rapid patch cycles, and optional guided setup when
              your organization needs custom onboarding.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
