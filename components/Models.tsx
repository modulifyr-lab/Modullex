import Link from 'next/link'

const MODELS = [
  {
    color: '#f5b52e',
    name: 'One-Time Purchase',
    desc: 'Pay once and own your license permanently. Built for local-first desktop software that delivers full value upfront without recurring rent.',
    bullets: [
      'Permanent license key with offline support',
      'Minor & security updates included',
      'Zero forced cloud subscriptions',
    ],
  },
  {
    color: '#ef4444',
    name: 'Subscription',
    desc: 'Predictable monthly or annual plans for software powered by continuous multi-region infrastructure, active monitoring, and real-time sync.',
    bullets: [
      'Transparent flat team pricing',
      'Cancel or switch tiers anytime',
      'Hosted uptime & alert delivery included',
    ],
  },
  {
    color: '#2fb8c8',
    name: 'Freemium',
    desc: 'Start immediately with a capable free-forever core tier. Upgrade only when your team needs automation, diffs, or extended capacity.',
    bullets: [
      'Core workflows free permanently',
      'No credit card or login to evaluate',
      'Clear one-click Pro unlock when ready',
    ],
  },
]

const PAYMENT_RAILS = [
  'eSewa',
  'Khalti',
  'Fonepay',
  'ConnectIPS',
  'Visa / Mastercard (USD)',
]

export default function Models() {
  return (
    <section className="models" id="models">
      <div className="container">
        <div className="section-tag">02 — Licensing &amp; Models</div>
        <h2 className="section-title">How Modullex software is licensed</h2>

        <div className="model-grid">
          {MODELS.map((m) => (
            <div className="mcard" key={m.name}>
              <div className="mcard-bar" style={{ background: m.color }} />
              <h3 className="mcard-name">{m.name}</h3>
              <p className="mcard-desc">{m.desc}</p>
              <ul className="mcard-list">
                {m.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="payment-strip">
          <div className="payment-strip-left">
            <span className="payment-label">Accepted Payments</span>
            <div className="payment-badges">
              {PAYMENT_RAILS.map((rail) => (
                <span key={rail} className="payment-badge">
                  {rail}
                </span>
              ))}
            </div>
          </div>

          <Link href="/terms#licensing" className="payment-terms-link">
            48-hour refund window &amp; licensing terms →
          </Link>
        </div>
      </div>
    </section>
  )
}
