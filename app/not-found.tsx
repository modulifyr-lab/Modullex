import Link from 'next/link'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className="notfound-wrap">
        <div className="container">
          <div className="notfound-card">
            <div className="section-tag">Error 404</div>
            <h1 className="page-title" style={{ marginBottom: '12px' }}>
              Route not found
            </h1>
            <p className="page-subtitle" style={{ marginBottom: '26px' }}>
              The software page or endpoint you requested doesn&apos;t exist on
              Modullex. Head back to the storefront to browse available releases.
            </p>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link href="/" className="btn-primary">
                Back to Storefront →
              </Link>
              <Link href="/products" className="btn-ghost">
                Browse Catalog
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
