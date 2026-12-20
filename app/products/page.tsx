import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import ProductGrid from '@/components/ProductGrid'
import ComparisonTable from '@/components/ComparisonTable'
import Models from '@/components/Models'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Products',
  description:
    'Browse The Planning Bord and StockBill—offline-first desktop ERP and Retail POS software built in-house by Modulifyr with transparent NPR and USD licensing.',
}

export default function ProductsPage() {
  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Modullex Storefront</div>
            <h1 className="page-title">Desktop Software Catalog</h1>
            <p className="page-subtitle">
              Two purpose-built offline desktop applications built in-house by
              Modulifyr—transparent one-time NPR and USD licensing with zero forced cloud
              subscriptions.
            </p>
          </div>
        </section>
        <ProductGrid />
        <hr className="section-div" />
        <ComparisonTable />
        <hr className="section-div" />
        <Models />
      </main>
      <Footer />
    </>
  )
}