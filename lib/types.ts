export interface Product {
  id: string
  codename: string
  name?: string          // revealed when product goes live
  category: string
  model: 'Freemium' | 'One-time' | 'Subscription'
  description: string
  status: 'in-development' | 'live' | 'archived'
}

export interface ApiResponse {
  success: boolean
  message: string
}

export interface WaitlistPayload {
  email: string
  productCode?: string  // optional per-product interest tracking
}