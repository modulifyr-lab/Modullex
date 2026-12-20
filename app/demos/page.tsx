import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import DemosClient from '@/components/DemosClient'

export const metadata: Metadata = {
  title: 'Compare & Live Demo',
  description:
    'Compare StockBill vs. The Planning Bord side-by-side, evaluate StockBill browser demo mode, and read Windows/macOS launch instructions.',
}

export default function DemosPage() {
  return (
    <>
      <Nav />
      <main>
        <DemosClient />
      </main>
      <Footer />
    </>
  )
}
