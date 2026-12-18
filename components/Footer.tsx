import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="ft-brand-title">
              Modullex
            </Link>
            <p className="ft-brand-desc">
              Commercial software division of Modulifyr. Ready-to-deploy tools built
              in-house with direct licensing and transparent ownership.
            </p>
            <span className="ft-status-pill">
              <span className="pulse-dot" aria-hidden="true" />
              All storefront systems operational
            </span>
          </div>

          <div>
            <div className="ft-col-title">Storefront</div>
            <div className="ft-col-links">
              <Link href="/products" className="ft-link">Products</Link>
              <Link href="/#models" className="ft-link">Licensing &amp; Pricing</Link>
              <Link href="/account" className="ft-link">License Portal</Link>
            </div>
          </div>

          <div>
            <div className="ft-col-title">Company</div>
            <div className="ft-col-links">
              <a
                href="https://modulifyr.com"
                className="ft-link"
                rel="noopener noreferrer"
                target="_blank"
              >
                Modulifyr.com ↗
              </a>
              <Link href="/contact" className="ft-link">Contact &amp; Support</Link>
              <a href="mailto:hello@modulifyr.com" className="ft-link">
                hello@modulifyr.com
              </a>
            </div>
          </div>

          <div>
            <div className="ft-col-title">Legal</div>
            <div className="ft-col-links">
              <Link href="/privacy" className="ft-link">Privacy Policy</Link>
              <Link href="/terms" className="ft-link">Terms of Use</Link>
              <Link href="/terms#licensing" className="ft-link">Licensing &amp; Refunds</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="ft-copy">
            © 2026 Modullex · A division of Modulifyr · Birtamode, Jhapa, Nepal · Sole Proprietor: Rijan Mainali
          </div>
          <div className="ft-copy">modullex.modulifyr.com</div>
        </div>
      </div>
    </footer>
  )
}
