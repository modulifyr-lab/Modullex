import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import ProductDetailClient from '@/components/ProductDetailClient'
import {
  getBaseUrl,
  getPublicNprGateways,
  getTaxConfig,
  isFoundingOfferEnabled,
  isPaddleServerCheckoutConfigured,
  STOCKBILL_FOUNDING_LIMIT,
} from '@/lib/config'
import { PRODUCTS, getProductBySlug } from '@/lib/data'
import {
  getDatabaseConfigurationError,
  getStore,
  isDatabaseAvailable,
  logMissingDatabaseConfigOnce,
} from '@/lib/db'
import {
  formatSeatCount,
  getPlansForProduct,
  getPublicPaddlePriceMap,
} from '@/lib/pricing'
import { fetchProductReleases } from '@/lib/releases'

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

  const nonce = (await headers()).get('x-nonce') ?? undefined
  const releases = await fetchProductReleases(product.slug)
  const release = releases[0] ?? null
  const databaseConfigured = isDatabaseAvailable()
  const foundingEnabled = databaseConfigured && isFoundingOfferEnabled()
  let foundingRemaining = 0

  if (!databaseConfigured) {
    logMissingDatabaseConfigOnce(getDatabaseConfigurationError())
  } else if (foundingEnabled && product.slug === 'stockbill') {
    try {
      const used = await getStore().countFoundingStockbillOrders()
      foundingRemaining = Math.max(0, STOCKBILL_FOUNDING_LIMIT - used)
    } catch {
      // Fail closed: hide the founding offer counter if DB lookup fails
      foundingRemaining = 0
    }
  }

  const baseUrl = getBaseUrl()
  const plans = getPlansForProduct(product.slug)
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: product.name,
    applicationCategory: product.category,
    operatingSystem: product.platforms.join(', '),
    description: product.shortSummary,
    url: `${baseUrl}/products/${product.slug}`,
    offers: plans.flatMap((plan) => {
      if (plan.model === 'one-time' && plan.oneTime) {
        return [
          {
            '@type': 'Offer',
            name: `${plan.name} (${formatSeatCount(plan.seats)})`,
            price: plan.oneTime.usd,
            priceCurrency: 'USD',
            description: plan.description,
            eligibleQuantity: {
              '@type': 'QuantitativeValue',
              value: plan.seats,
              unitText: 'computers',
            },
          },
        ]
      }
      const subOffers = []
      if (plan.monthly) {
        subOffers.push({
          '@type': 'Offer',
          name: `${plan.name} Monthly (${formatSeatCount(plan.seats)})`,
          price: plan.monthly.usd,
          priceCurrency: 'USD',
          description: plan.description,
          eligibleQuantity: {
            '@type': 'QuantitativeValue',
            value: plan.seats,
            unitText: 'computers',
          },
        })
      }
      if (plan.annual) {
        subOffers.push({
          '@type': 'Offer',
          name: `${plan.name} Yearly (${formatSeatCount(plan.seats)})`,
          price: plan.annual.usd,
          priceCurrency: 'USD',
          description: plan.description,
          eligibleQuantity: {
            '@type': 'QuantitativeValue',
            value: plan.seats,
            unitText: 'computers',
          },
        })
      }
      return subOffers
    }),
  }

  return (
    <>
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <Nav />
      <main>
        <ProductDetailClient
          product={product}
          initialRelease={release}
          initialReleases={releases}
          initialDatabaseConfigured={databaseConfigured}
          initialFoundingEnabled={foundingEnabled}
          initialFoundingRemaining={foundingRemaining}
          initialNprGateways={getPublicNprGateways()}
          initialPaddlePrices={getPublicPaddlePriceMap()}
          initialPaddleConfigured={isPaddleServerCheckoutConfigured()}
          initialTax={getTaxConfig()}
        />
      </main>
      <Footer />
    </>
  )
}
