import Link from 'next/link'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer>
      <div className="container">
        <div className="footer-inner">
          <div className="ft-brand">
            <Link href="/" className="ft-brand-name">
              Modulifyr · Virtual
            </Link>
            <span className="ft-sub">
              A division of Modulifyr · virtual.modulifyr.com
            </span>
          </div>

          <div className="ft-links">
            <Link href="/products" className="ft-link">Products</Link>
            <a href="https://modulifyr.com" className="ft-link" rel="noopener noreferrer" target="_blank">
              Modulifyr.com
           </a>
            <a href="mailto:hello@modulifyr.com" className="ft-link">Contact</a>
            <Link href="/privacy" className="ft-link">Privacy</Link>
            <Link href="/terms" className="ft-link">Terms</Link>
          </div>

          <div className="ft-copy">
            © {year} Modulifyr<br />
            Birtamode, Jhapa, Nepal<br />
            Sole Proprietor: Rijan
          </div>
        </div>
      </div>
    </footer>
  )
}
