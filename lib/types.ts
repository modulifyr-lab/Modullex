export interface Product {
  id: string
  codename: string
  category: string
  model: 'Freemium' | 'One-time' | 'Subscription'
  description: string
  status: 'in-development' | 'live' | 'archived'
}

export interface ApiResponse {
  success: boolean
  message: string
}
