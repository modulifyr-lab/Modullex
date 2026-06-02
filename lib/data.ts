import type { Product } from './types'

export const PRODUCTS: Product[] = [
  {
    id: '1',
    codename: 'PRJ-001',
    category: 'Productivity',
    model: 'Freemium',
    description: 'An internal tool being productized for public release. Free tier covers core usage. Paid tiers unlock extended capacity and integrations.',
    status: 'in-development',
  },
  {
    id: '2',
    codename: 'PRJ-002',
    category: 'Developer Tools',
    model: 'One-time',
    description: 'A focused utility built around modular architecture principles. Buy once, own permanently. No subscription, no renewal pressure.',
    status: 'in-development',
  },
  {
    id: '3',
    codename: 'PRJ-003',
    category: 'Infrastructure',
    model: 'Subscription',
    description: 'Opinionated software for users who need structure, not configuration. Continuous value delivered through ongoing updates and infrastructure.',
    status: 'in-development',
  },
]

export const MODEL_COLORS: Record<Product['model'], string> = {
  Freemium: '#2FB8C8',
  'One-time': '#F5B52E',
  Subscription: '#E84530',
}

export function getProductByPriceId(priceId: string): Product | undefined {
  return PRODUCTS.find(product => product.paddlePriceId === priceId)
}
