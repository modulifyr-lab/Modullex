/**
 * Eagerly initialises Paddle.js on mount so the first checkout
 * click is instant rather than waiting for initialisation.
 *
 * Place this inside <body> in layout.tsx — it renders nothing.
 */
'use client'

import { useEffect } from 'react'
import { getPaddle } from '@/lib/paddle.client'

export default function PaddleProvider() {
  useEffect(() => {
    // Warm up the singleton — ignore the returned instance here;
    // ProductGrid will call getPaddle() again when needed.
    getPaddle().catch((err) =>
      console.error('[PaddleProvider] init failed:', err)
    )
  }, [])

  return null
}