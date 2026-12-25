import { NextResponse } from 'next/server'
import {
  getPublicNprGateways,
  getTaxConfig,
  isFoundingOfferEnabled,
  isPaddleServerCheckoutConfigured,
  STOCKBILL_FOUNDING_LIMIT,
} from '@/lib/config'
import {
  getDatabaseConfigurationError,
  getStore,
  isDatabaseAvailable,
  logMissingDatabaseConfigOnce,
} from '@/lib/db'
import { DATABASE_UNAVAILABLE_MESSAGE } from '@/lib/db-guard'
import { getPublicPaddlePriceMap } from '@/lib/pricing'

export const dynamic = 'force-dynamic'

export async function GET(): Promise<NextResponse> {
  if (!isDatabaseAvailable()) {
    logMissingDatabaseConfigOnce(getDatabaseConfigurationError())
    return NextResponse.json(
      {
        error: DATABASE_UNAVAILABLE_MESSAGE,
        message: DATABASE_UNAVAILABLE_MESSAGE,
        databaseConfigured: false,
        foundingEnabled: false,
        foundingLimit: STOCKBILL_FOUNDING_LIMIT,
        foundingRemaining: 0,
      },
      {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      }
    )
  }

  const foundingEnabled = isFoundingOfferEnabled()
  let foundingRemaining = 0

  if (foundingEnabled) {
    try {
      const store = getStore()
      const used = await store.countFoundingStockbillOrders()
      foundingRemaining = Math.max(0, STOCKBILL_FOUNDING_LIMIT - used)
    } catch {
      // Fail closed: hide the founding offer counter if DB count cannot be read
      foundingRemaining = 0
    }
  }

  return NextResponse.json(
    {
      databaseConfigured: true,
      foundingEnabled,
      foundingLimit: STOCKBILL_FOUNDING_LIMIT,
      foundingRemaining,
      tax: getTaxConfig(),
      nprGateways: getPublicNprGateways(),
      paddlePrices: getPublicPaddlePriceMap(),
      paddleConfigured: isPaddleServerCheckoutConfigured(),
    },
    { status: 200 }
  )
}
