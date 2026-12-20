import Link from 'next/link'
import { getLegalConfig } from '@/lib/config'

export default function Footer() {
  const legal = getLegalConfig()

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="ft-brand-title">
              {legal.entityName}
            </Link>
            <p className="ft-brand-desc">
              Desktop software built by {legal.parentBrand}. Local-first applications with a
              14-day free trial and clear one-time or subscription licensing.
            </p>
          </div>

          <div>
            <div className="ft-col-title">Products</div>
            <div className="ft-col-links">
              <Link href="/products/stockbill" className="ft-link">
                StockBill
              </Link>
              <Link href="/products/planning-bord" className="ft-link">
                The Planning Bord
              </Link>
              <Link href="/demos" className="ft-link">
                Compare &amp; Trial
              </Link>
              <Link href="/#models" className="ft-link">
                Licensing &amp; Pricing
              </Link>
            </div>
          </div>

          <div>
            <div className="ft-col-title">Account &amp; Support</div>
            <div className="ft-col-links">
              <Link href="/account" className="ft-link">
                My Account
              </Link>
              <Link href="/contact" className="ft-link">
                Contact
              </Link>
              {legal.supportEmail && (
                <a href={`mailto:${legal.supportEmail}`} className="ft-link">
                  {legal.supportEmail}
                </a>
              )}
            </div>
          </div>

          <div>
            <div className="ft-col-title">Legal</div>
            <div className="ft-col-links">
              <Link href="/privacy" className="ft-link">
                Privacy Policy
              </Link>
              <Link href="/terms" className="ft-link">
                Terms &amp; Licensing
              </Link>
              <Link href="/terms#refunds" className="ft-link">
                Refund Policy
              </Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="ft-copy">
            © 2026 {legal.entityName} · {legal.parentBrand} · {legal.address}
            {legal.proprietor ? ` · ${legal.proprietor}` : ''}
          </div>
          <div className="ft-copy">modullex.modulifyr.com</div>
        </div>
      </div>
    </footer>
  )
}
