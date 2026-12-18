import type { Metadata } from 'next'
import { Suspense } from 'react'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import DemosShowcase from '@/components/DemosShowcase'

export const metadata: Metadata = {
  title: 'Interactive Demos',
  description:
    'Explore interactive walkthroughs and UI previews for Modullex commercial software products.',
}

export default function DemosPage() {
  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <div className="section-tag">Interactive Walkthroughs</div>
            <h1 className="page-title">Product Demos</h1>
            <p className="page-subtitle">
              Step through core workflows across Modullex desktop, developer, and
              infrastructure products before choosing a license.
            </p>
          </div>
        </section>

        <Suspense
          fallback={
            <div className="container" style={{ padding: '48px 0', color: 'var(--text-muted)' }}>
              Loading interactive demos...
            </div>
          }
        >
          <DemosShowcase />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}
