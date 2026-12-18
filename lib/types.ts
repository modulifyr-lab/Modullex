// ─────────────────────────────────────────────
// Modullex — Storefront Types
// ─────────────────────────────────────────────

export type Platform = 'Desktop' | 'Web' | 'Mobile'
export type PricingModel = 'Freemium' | 'One-time' | 'Subscription'
export type ProductStatus = 'available' | 'beta' | 'upcoming'
export type PreviewVariant = 'workspace' | 'terminal' | 'analytics' | 'sync'

export interface ProductTier {
  id: string
  name: string
  price: string
  nprPrice?: string
  billingLabel: string
  badge?: string
  description: string
  features: string[]
  paddlePriceId?: string
  ctaLabel: string
}

export interface ProductSpec {
  label: string
  value: string
}

export interface ProductFaq {
  question: string
  answer: string
}

export interface DemoStep {
  title: string
  caption: string
  variant: PreviewVariant
}

export interface ProductDownload {
  os: string
  fileName: string
  size: string
  sha256: string
}

export interface ProductChangelogEntry {
  version: string
  date: string
  notes: string[]
}

export interface Product {
  id: string
  slug: string
  codename: string
  name: string
  tagline: string
  description: string
  longDescription: string
  category: string
  status: ProductStatus
  pricingModel: PricingModel
  startingPrice: string
  platforms: Platform[]
  version: string
  previewImage?: string
  previewVariant: PreviewVariant
  galleryImages: {
    label: string
    src?: string
    variant: PreviewVariant
  }[]
  highlights: {
    title: string
    description: string
  }[]
  tiers: ProductTier[]
  specs: ProductSpec[]
  faq: ProductFaq[]
  demoSummary: string
  demoVideoUrl?: string
  demoSteps: DemoStep[]
  downloads: ProductDownload[]
  changelog: ProductChangelogEntry[]
  paddlePriceId?: string
  downloadFileName?: string
  maxActivations?: number
}

export interface ApiResponse {
  success: boolean
  message: string
}

export interface WaitlistPayload {
  email: string
  productCode?: string
}

export interface ContactPayload {
  name: string
  email: string
  topic: 'Licensing' | 'Support' | 'Custom Setup'
  message: string
}

export type PaymentMethod =
  | 'paddle-usd'
  | 'esewa'
  | 'khalti'
  | 'fonepay'
  | 'connectips'
  | 'free-tier'

export interface CheckoutPayload {
  productId: string
  tierId: string
  customerEmail: string
  customerName: string
  paymentMethod: PaymentMethod
  paymentReference?: string
}

export interface CheckoutResponse {
  success: boolean
  message: string
  order?: Order
}

// ── Orders (stored after checkout or Paddle webhook fires) ──────────────────
export interface Order {
  id: string
  productId: string
  productCodename: string
  orderId: string
  customerEmail: string
  status: 'active' | 'refunded' | 'revoked'
  createdAt: string
  licenseKey?: string
}