import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import ProductGrid from '@/components/ProductGrid'
import Models from '@/components/Models'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Products',
  description:
    'Browse commercial software built in-house by Modullex. One-time licenses, Freemium developer tools, and flat-rate subscriptions.',
}

export default function ProductsPage() {
  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Modullex Storefront</div>
            <h1 className="page-title">Software Catalog</h1>
            <p className="page-subtitle">
              Every product built internally by Modulifyr—available with direct
              licensing, offline-capable installers, and transparent NPR + USD pricing.
            </p>
          </div>
        </section>
        <ProductGrid />
        <hr className="section-div" />
        <Models />
      </main>
      <Footer />
    </>
  )
}