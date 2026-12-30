// ─────────────────────────────────────────────
// Modullex — Storefront Types
// ─────────────────────────────────────────────

import type { BillingInterval, BillingModel, PlanCode, ProductSlug } from './pricing'

export type CurrencyCode = 'NPR' | 'USD'
export type OperatingSystem = 'Windows' | 'macOS' | 'Linux'
export type ProductStatus = 'available' | 'beta'

export interface ProductSpec {
  label: string
  value: string
}

export interface ProductFaq {
  question: string
  answer: string
}

export interface ProductScreenshot {
  label: string
  src: string
}

export interface Product {
  id: string
  slug: ProductSlug
  name: string
  shortSummary: string
  longDescription: string
  category: string
  status: ProductStatus
  billingModel: BillingModel
  platforms: OperatingSystem[]
  platformSummary: string
  previewImage: string
  galleryImages: ProductScreenshot[]
  video?: {
    src: string
    poster: string
  }
  highlights: {
    title: string
    description: string
  }[]
  specs: ProductSpec[]
  faq: ProductFaq[]
  trialNote: string
}

export interface ComparisonMetric {
  dimension: string
  stockbillValue: string
  planningBordValue: string
}

export interface ApiResponse {
  success: boolean
  message: string
}

export interface WaitlistPayload {
  email: string
  productCode?: string
}

export type ContactTopic =
  | 'Licensing'
  | 'Support'
  | 'Custom Setup'
  | 'Trial Installer'
  | 'Live Walkthrough'
  | 'License Recovery'

export interface ContactPayload {
  name: string
  email: string
  topic: ContactTopic
  message: string
  phone?: string
  businessName?: string
  product?: string
}

export type OrderStatus =
  | 'pending_payment'
  | 'active'
  | 'rejected'
  | 'fulfilment_failed'
  | 'needs_manual_review'
  | 'past_due'
  | 'canceled'
  | 'revoked'

export type PaymentMethod = 'esewa' | 'khalti' | 'fonepay' | 'bank' | 'paddle'

export interface OrderRecord {
  id: string
  external_ref: string
  product_slug: ProductSlug
  plan_code: PlanCode
  billing_model: BillingModel
  billing_interval: BillingInterval
  seats: number
  status: OrderStatus
  amount: number
  currency: CurrencyCode
  payment_method: PaymentMethod
  payment_reference: string | null
  customer_name: string
  customer_email: string
  business_name: string | null
  phone: string | null
  license_id: string | null
  key_last4: string | null
  expires_at: string | null
  updates_until: string | null
  paddle_transaction_id: string | null
  paddle_subscription_id: string | null
  paddle_customer_id: string | null
  paddle_price_id: string | null
  rejection_reason: string | null
  fulfilment_error: string | null
  is_founding: boolean
  created_at: string
  updated_at: string
  approved_at: string | null
  approved_by: string | null
}