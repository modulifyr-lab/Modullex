export default function HighlightsBento() {
  return (
    <section className="bento-section">
      <div className="container">
        <div className="section-tag">Storefront Architecture</div>
        <h2 className="section-title">Desktop software built to own and run locally</h2>

        <div className="bento-grid">
          <div className="bento-card bento-card--wide">
            <div className="bento-kicker">Workflow · 3 Steps</div>
            <h3 className="bento-title">How Modullex Works</h3>
            <p className="bento-desc">
              No discovery calls, no multi-week proposals. Pick your software, select a
              license tier, and install directly on your workstation.
            </p>
            <div className="flow-steps">
              <div className="flow-step">
                <div className="flow-step-num">01 · PICK SOFTWARE</div>
                <div className="flow-step-label">Inspect Specs &amp; Screens</div>
                <div className="flow-step-note">Review modules, OS installers, and release history.</div>
              </div>
              <div className="flow-step">
                <div className="flow-step-num">02 · CHOOSE LICENSE</div>
                <div className="flow-step-label">Pay in NPR or USD</div>
                <div className="flow-step-note">One-time ownership via local QR or global card.</div>
              </div>
              <div className="flow-step">
                <div className="flow-step-num">03 · INSTALL &amp; RUN</div>
                <div className="flow-step-label">Download Installer</div>
                <div className="flow-step-note">Access binaries &amp; keys anytime in your Portal.</div>
              </div>
            </div>
          </div>

          <div className="bento-card">
            <div className="bento-kicker">01 · Local Execution</div>
            <h3 className="bento-title">Zero Cloud Lock-In</h3>
            <p className="bento-desc">
              Both The Planning Bord and StockBill store operational data locally on your
              machine—built to stay fast even when the internet drops.
            </p>
          </div>

          <div className="bento-card">
            <div className="bento-kicker">02 · Release Pipeline</div>
            <h3 className="bento-title">In-App Auto-Updates</h3>
            <p className="bento-desc">
              Packaged installers ship directly through GitHub Releases with built-in
              in-app update checking and verified SQLite backups.
            </p>
          </div>

          <div className="bento-card bento-card--wide" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div className="bento-kicker">03 · Engineering Backing</div>
            <h3 className="bento-title">Backed by Modulifyr</h3>
            <p className="bento-desc">
              Every product is engineered, documented, and maintained directly by Modulifyr
              —with optional guided installation, barcode/thermal printer setup, and CSV
              migration assistance via our Contact desk.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
