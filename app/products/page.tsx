import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import ProductGrid from '@/components/ProductGrid'

export const metadata: Metadata = {
  title: 'Products — Modulifyr Virtual',
  description: 'Software products built by Modulifyr Virtual. Opinionated consumer software, available for one-time purchase, subscription, or freemium.',
}

export default function ProductsPage() {
  return (
    <>
      <Nav />
      <ProductGrid />
      <Footer />
    </>
  )
}