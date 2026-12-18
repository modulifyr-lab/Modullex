/**
 * Client-side Paddle initialisation — browser only.
 * Never import this file from a server component or API route.
 *
 * Uses a module-level singleton so Paddle.js is initialised once
 * across the app regardless of how many components call getPaddle().
 */
import { initializePaddle, type Paddle } from '@paddle/paddle-js'

let instance: Paddle | undefined
let initialising = false
let initPromise: Promise<Paddle | undefined> | null = null

export async function getPaddle(): Promise<Paddle | undefined> {
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? ''
  if (!token) return undefined

  if (instance) return instance
  if (initPromise) return initPromise

  initialising = true
  initPromise = initializePaddle({
    environment:
      process.env.NEXT_PUBLIC_PADDLE_ENV === 'sandbox'
        ? 'sandbox'
        : 'production',
    token,
  }).then((paddle) => {
    instance = paddle
    initialising = false
    return paddle
  })

  return initPromise
}