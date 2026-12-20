'use client'

import { initializePaddle, type Paddle } from '@paddle/paddle-js'

let paddlePromise: Promise<Paddle | null> | null = null

export async function getPaddleInstance(): Promise<Paddle | null> {
  if (typeof window === 'undefined') return null
  const token = (process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? '').trim()
  if (!token) return null

  const env =
    process.env.NEXT_PUBLIC_PADDLE_ENV === 'production' ? 'production' : 'sandbox'

  if (!paddlePromise) {
    paddlePromise = initializePaddle({
      environment: env,
      token,
    }).then((instance) => instance ?? null)
  }

  return paddlePromise
}

export async function openPaddleOverlayCheckout(params: {
  priceId: string
  customerEmail?: string
  customData?: Record<string, string>
  successUrl?: string
}): Promise<{ opened: boolean; error?: string }> {
  const paddle = await getPaddleInstance()
  if (!paddle) {
    return {
      opened: false,
      error: 'International card checkout is not configured yet.',
    }
  }

  try {
    paddle.Checkout.open({
      items: [{ priceId: params.priceId, quantity: 1 }],
      customer: params.customerEmail ? { email: params.customerEmail } : undefined,
      customData: params.customData,
      settings: {
        displayMode: 'overlay',
        theme: 'dark',
        locale: 'en',
        successUrl: params.successUrl,
      },
    })
    return { opened: true }
  } catch {
    return {
      opened: false,
      error: 'Could not open Paddle checkout. Please try again.',
    }
  }
}
