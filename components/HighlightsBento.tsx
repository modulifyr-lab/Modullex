export default function HighlightsBento() {
  return (
    <section className="bento-section">
      <div className="container">
        <div className="section-tag">Why Modullex</div>
        <h2 className="section-title">Built for real counters and offices</h2>

        <div className="bento-grid">
          <div className="bento-card bento-card--wide">
            <div className="bento-kicker">Architecture</div>
            <h3 className="bento-title">Offline-First Local Storage</h3>
            <p className="bento-desc">
              StockBill stores catalogs, bills, and Customer Khata inside a local SQLite
              database with backup and restore. The Planning Bord runs on an embedded
              local Node.js / Express 5 loopback workspace (127.0.0.1)—so neither product
              pauses when shop internet drops.
            </p>
          </div>

          <div className="bento-card">
            <div className="bento-kicker">Trial</div>
            <h3 className="bento-title">14-Day Read-Only Fallback</h3>
            <p className="bento-desc">
              Try either app before buying. After 14 days without a key—or after a
              subscription expires—records stay viewable, printable, and exportable.
            </p>
          </div>

          <div className="bento-card">
            <div className="bento-kicker">Licensing</div>
            <h3 className="bento-title">One-Time or Subscription</h3>
            <p className="bento-desc">
              StockBill is sold one-time with perpetual use and 12 months of updates.
              The Planning Bord is a monthly or annual subscription (annual = 10 months).
            </p>
          </div>

          <div className="bento-card bento-card--wide">
            <div className="bento-kicker">Fulfilment</div>
            <h3 className="bento-title">Verified License Delivery</h3>
            <p className="bento-desc">
              International USD payments run through Paddle as merchant of record. Nepal
              NPR transfers are verified against our receiving account before your license
              key is issued and delivered by email. Manage seats and request replacement
              keys anytime in My Account.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
