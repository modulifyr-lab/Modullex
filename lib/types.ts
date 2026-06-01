// ─────────────────────────────────────────────
// Modulifyr Virtual — Storefront Types
// ─────────────────────────────────────────────

export interface Product {
  id: string
  codename: string
  name?: string
  category: string
  model: 'Freemium' | 'One-time' | 'Subscription'
  description: string
  status: 'in-development' | 'live' | 'archived'
  pricing?: {
    oneTime?:      number   // USD, for One-time products
    monthly?:      number   // USD, for Subscription
    annual?:       number   // USD, discounted annual
    freeForever?:  boolean  // Freemium base tier
  }
  // Set when the product goes live in Paddle
  paddlePriceId?:    string  // e.g. "pri_01abc..."
  downloadFileName?: string  // used by licensing service
  maxActivations?:   number  // default 2
}

export interface ApiResponse {
  success: boolean
  message: string
}

export interface WaitlistPayload {
  email:        string
  productCode?: string
}

// ── Orders (stored after Paddle webhook fires) ──────────────────────────────
export interface Order {
  id:              string
  productId:       string
  productCodename: string
  orderId:         string   // Paddle transaction ID  e.g. txn_xxx
  customerEmail:   string
  status:          'active' | 'refunded' | 'revoked'
  createdAt:       string
  licenseKey?:     string
}