import { NextResponse } from 'next/server'
import {
  getPublicNprGateways,
  getTaxConfig,
  isFoundingOfferEnabled,
  STOCKBILL_FOUNDING_LIMIT,
} from '@/lib/config'
import { getStore } from '@/lib/db'
import { getPublicPaddlePriceMap } from '@/lib/pricing'

export async function GET(): Promise<NextResponse> {
  const foundingEnabled = isFoundingOfferEnabled()
  let foundingRemaining = 0

  if (foundingEnabled) {
    try {
      const store = getStore()
      const used = await store.countFoundingStockbillOrders()
      foundingRemaining = Math.max(0, STOCKBILL_FOUNDING_LIMIT - used)
    } catch {
      foundingRemaining = 0
    }
  }

  return NextResponse.json(
    {
      foundingEnabled,
      foundingLimit: STOCKBILL_FOUNDING_LIMIT,
      foundingRemaining,
      tax: getTaxConfig(),
      nprGateways: getPublicNprGateways(),
      paddlePrices: getPublicPaddlePriceMap(),
      paddleConfigured: Boolean((process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? '').trim()),
    },
    { status: 200 }
  )
}
