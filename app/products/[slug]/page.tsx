import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import ProductDetailClient from '@/components/ProductDetailClient'
import {
  getPublicNprGateways,
  getTaxConfig,
  isFoundingOfferEnabled,
  STOCKBILL_FOUNDING_LIMIT,
} from '@/lib/config'
import { PRODUCTS, getProductBySlug } from '@/lib/data'
import { getStore } from '@/lib/db'
import { getPublicPaddlePriceMap } from '@/lib/pricing'
import { fetchProductRelease } from '@/lib/releases'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({
    slug: product.slug,
  }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const product = getProductBySlug(slug)

  if (!product) {
    return { title: 'Software Not Found' }
  }

  return {
    title: product.name,
    description: product.shortSummary,
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const product = getProductBySlug(slug)

  if (!product) {
    notFound()
  }

  const release = await fetchProductRelease(product.slug)
  const foundingEnabled = isFoundingOfferEnabled()
  let foundingRemaining = 0

  if (foundingEnabled && product.slug === 'stockbill') {
    try {
      const used = await getStore().countFoundingStockbillOrders()
      foundingRemaining = Math.max(0, STOCKBILL_FOUNDING_LIMIT - used)
    } catch {
      foundingRemaining = 0
    }
  }

  return (
    <>
      <Nav />
      <main>
        <ProductDetailClient
          product={product}
          initialRelease={release}
          initialFoundingEnabled={foundingEnabled}
          initialFoundingRemaining={foundingRemaining}
          initialNprGateways={getPublicNprGateways()}
          initialPaddlePrices={getPublicPaddlePriceMap()}
          initialPaddleConfigured={Boolean(
            (process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? '').trim()
          )}
          initialTax={getTaxConfig()}
        />
      </main>
      <Footer />
    </>
  )
}
