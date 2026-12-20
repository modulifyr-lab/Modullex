// ─────────────────────────────────────────────
// Modullex — Single Source of Truth for Pricing, Seats & Paddle Price IDs
// ─────────────────────────────────────────────

import { isFoundingOfferEnabled, STOCKBILL_FOUNDING_LIMIT } from './config'

export type ProductSlug = 'stockbill' | 'planning-bord'
export type BillingModel = 'one-time' | 'subscription'
export type BillingInterval = 'one_time' | 'month' | 'year'
export type PlanCode = 'STD' | 'PACK' | 'SINGLE' | 'PRO' | 'ENT'
export type Currency = 'NPR' | 'USD'

/**
 * Single source of truth for plan seat counts.
 * Must match the license server plan definitions exactly.
 */
export const PLAN_SEATS: Record<ProductSlug, Partial<Record<PlanCode, number>>> = {
  stockbill: {
    STD: 2,
    PACK: 5,
  },
  'planning-bord': {
    SINGLE: 1,
    PRO: 5,
    ENT: 25,
  },
}

export function formatSeatCount(seats: number): string {
  return `${seats} ${seats === 1 ? 'computer' : 'computers'}`
}

export interface PricePair {
  npr: number
  usd: number
}

export interface PlanDefinition {
  productSlug: ProductSlug
  planCode: PlanCode
  name: string
  model: BillingModel
  seats: number
  description: string
  badge?: string
  features: string[]
  // One-time pricing (StockBill)
  oneTime?: PricePair
  foundingOneTime?: PricePair
  updatesMonths?: number
  // Subscription pricing (The Planning Bord): annual = 10 months
  monthly?: PricePair
  annual?: PricePair
}

export interface PaddlePriceMapping {
  productSlug: ProductSlug
  planCode: PlanCode
  interval: BillingInterval
}

const SB_STD_SEATS = PLAN_SEATS.stockbill.STD!
const SB_PACK_SEATS = PLAN_SEATS.stockbill.PACK!
const PB_SINGLE_SEATS = PLAN_SEATS['planning-bord'].SINGLE!
const PB_PRO_SEATS = PLAN_SEATS['planning-bord'].PRO!
const PB_ENT_SEATS = PLAN_SEATS['planning-bord'].ENT!

export const PLAN_CATALOG: Record<ProductSlug, PlanDefinition[]> = {
  stockbill: [
    {
      productSlug: 'stockbill',
      planCode: 'STD',
      name: 'Standard',
      model: 'one-time',
      seats: SB_STD_SEATS,
      description: `Perpetual shop license for up to ${formatSeatCount(SB_STD_SEATS)} with 12 months of software updates (renewable).`,
      oneTime: { npr: 9999, usd: 75 },
      foundingOneTime: { npr: 7999, usd: 75 },
      updatesMonths: 12,
      features: [
        `Use on up to ${formatSeatCount(SB_STD_SEATS)}`,
        'Perpetual license to the installed version',
        '12 months of updates included (renewable)',
        'Local SQLite storage with backup & restore',
        'POS billing, Customer Khata, VAT & Z-Reports',
      ],
    },
    {
      productSlug: 'stockbill',
      planCode: 'PACK',
      name: 'Multi-Counter Pack',
      model: 'one-time',
      seats: SB_PACK_SEATS,
      badge: `${SB_PACK_SEATS} Computers`,
      description: `Perpetual shop license for up to ${formatSeatCount(SB_PACK_SEATS)} with 12 months of software updates (renewable).`,
      oneTime: { npr: 17999, usd: 135 },
      foundingOneTime: { npr: 14999, usd: 135 },
      updatesMonths: 12,
      features: [
        `Use on up to ${formatSeatCount(SB_PACK_SEATS)}`,
        'Perpetual license to the installed version',
        '12 months of updates included (renewable)',
        'Owner vs. Desk Clerk role controls',
        'Thermal receipts, A4 PDFs & barcode sheets',
      ],
    },
  ],
  'planning-bord': [
    {
      productSlug: 'planning-bord',
      planCode: 'SINGLE',
      name: 'Single',
      model: 'subscription',
      seats: PB_SINGLE_SEATS,
      description: `Desktop ERP subscription for ${formatSeatCount(PB_SINGLE_SEATS)}. Annual billing equals 10 months.`,
      monthly: { npr: 990, usd: 10 },
      annual: { npr: 9900, usd: 100 },
      features: [
        `Use on up to ${formatSeatCount(PB_SINGLE_SEATS)}`,
        'Access while subscription is active',
        'Read-only mode after expiry — data stays exportable',
        'Dashboard, Inventory & BOM, Orders & Invoices',
        'General Ledger, Projects & CRM inside local workspace',
        'Software updates included during active subscription',
      ],
    },
    {
      productSlug: 'planning-bord',
      planCode: 'PRO',
      name: 'Professional',
      model: 'subscription',
      seats: PB_PRO_SEATS,
      badge: 'Most Common',
      description: `Expanded desktop ERP subscription for up to ${formatSeatCount(PB_PRO_SEATS)}. Annual billing equals 10 months.`,
      monthly: { npr: 2990, usd: 25 },
      annual: { npr: 29900, usd: 250 },
      features: [
        `Use on up to ${formatSeatCount(PB_PRO_SEATS)}`,
        'Access while subscription is active',
        'Read-only mode after expiry — data stays exportable',
        'Full ERP, Finance, BOM, Gantt, CRM & HR modules',
        'Role-based access matrix (CEO, Manager, Finance, Staff)',
        'Software updates included during active subscription',
      ],
    },
    {
      productSlug: 'planning-bord',
      planCode: 'ENT',
      name: 'Enterprise',
      model: 'subscription',
      seats: PB_ENT_SEATS,
      description: `Multi-workstation ERP subscription for up to ${formatSeatCount(PB_ENT_SEATS)}. Annual billing equals 10 months.`,
      monthly: { npr: 5990, usd: 49 },
      annual: { npr: 59900, usd: 490 },
      features: [
        `Use on up to ${formatSeatCount(PB_ENT_SEATS)}`,
        'Access while subscription is active',
        'Read-only mode after expiry — data stays exportable',
        'Full audit-locked invoices & journal reversals',
        'Software updates included during active subscription',
      ],
    },
  ],
}

export function formatPlanSeatsSummary(productSlug: ProductSlug): string {
  const parts = PLAN_CATALOG[productSlug].map(
    (p) => `${p.name} (${formatSeatCount(p.seats)})`
  )
  if (parts.length <= 1) return parts[0] ?? ''
  if (parts.length === 2) return `${parts[0]} or ${parts[1]}`
  return `${parts.slice(0, -1).join(', ')}, or ${parts[parts.length - 1]}`
}

export function formatProductSeatNumbers(productSlug: ProductSlug): string {
  const nums = PLAN_CATALOG[productSlug].map((p) => String(p.seats))
  if (nums.length <= 1) return nums[0] ? `${nums[0]} computer` : ''
  if (nums.length === 2) return `${nums[0]} or ${nums[1]} computers`
  return `${nums.slice(0, -1).join(', ')}, or ${nums[nums.length - 1]} computers`
}

/**
 * Env var mapping for Paddle price IDs — ONE config table used by both checkout & webhooks.
 * Public env vars are used so client components know whether a tier+interval has a live price ID
 * without leaking secrets.
 */
function getPaddleEnvMap(): Array<{ priceId: string; mapping: PaddlePriceMapping }> {
  const entries: Array<{ env: string | undefined; mapping: PaddlePriceMapping }> = [
    {
      env: process.env.NEXT_PUBLIC_PADDLE_PRICE_STOCKBILL_STD,
      mapping: { productSlug: 'stockbill', planCode: 'STD', interval: 'one_time' },
    },
    {
      env: process.env.NEXT_PUBLIC_PADDLE_PRICE_STOCKBILL_PACK,
      mapping: { productSlug: 'stockbill', planCode: 'PACK', interval: 'one_time' },
    },
    {
      env: process.env.NEXT_PUBLIC_PADDLE_PRICE_PB_SINGLE_MONTH,
      mapping: { productSlug: 'planning-bord', planCode: 'SINGLE', interval: 'month' },
    },
    {
      env: process.env.NEXT_PUBLIC_PADDLE_PRICE_PB_SINGLE_YEAR,
      mapping: { productSlug: 'planning-bord', planCode: 'SINGLE', interval: 'year' },
    },
    {
      env: process.env.NEXT_PUBLIC_PADDLE_PRICE_PB_PRO_MONTH,
      mapping: { productSlug: 'planning-bord', planCode: 'PRO', interval: 'month' },
    },
    {
      env: process.env.NEXT_PUBLIC_PADDLE_PRICE_PB_PRO_YEAR,
      mapping: { productSlug: 'planning-bord', planCode: 'PRO', interval: 'year' },
    },
    {
      env: process.env.NEXT_PUBLIC_PADDLE_PRICE_PB_ENT_MONTH,
      mapping: { productSlug: 'planning-bord', planCode: 'ENT', interval: 'month' },
    },
    {
      env: process.env.NEXT_PUBLIC_PADDLE_PRICE_PB_ENT_YEAR,
      mapping: { productSlug: 'planning-bord', planCode: 'ENT', interval: 'year' },
    },
  ]

  return entries
    .map((e) => ({ priceId: (e.env ?? '').trim(), mapping: e.mapping }))
    .filter((e) => Boolean(e.priceId))
}

export function mapPaddlePriceId(priceId: string): PaddlePriceMapping | null {
  const normalized = priceId.trim()
  if (!normalized) return null
  const found = getPaddleEnvMap().find((e) => e.priceId === normalized)
  return found ? found.mapping : null
}

export function resolvePaddlePriceId(
  productSlug: ProductSlug,
  planCode: PlanCode,
  interval: BillingInterval
): string | null {
  const found = getPaddleEnvMap().find(
    (e) =>
      e.mapping.productSlug === productSlug &&
      e.mapping.planCode === planCode &&
      e.mapping.interval === interval
  )
  return found ? found.priceId : null
}

export function getPublicPaddlePriceMap(): Record<string, string | null> {
  return {
    'stockbill:STD:one_time': resolvePaddlePriceId('stockbill', 'STD', 'one_time'),
    'stockbill:PACK:one_time': resolvePaddlePriceId('stockbill', 'PACK', 'one_time'),
    'planning-bord:SINGLE:month': resolvePaddlePriceId('planning-bord', 'SINGLE', 'month'),
    'planning-bord:SINGLE:year': resolvePaddlePriceId('planning-bord', 'SINGLE', 'year'),
    'planning-bord:PRO:month': resolvePaddlePriceId('planning-bord', 'PRO', 'month'),
    'planning-bord:PRO:year': resolvePaddlePriceId('planning-bord', 'PRO', 'year'),
    'planning-bord:ENT:month': resolvePaddlePriceId('planning-bord', 'ENT', 'month'),
    'planning-bord:ENT:year': resolvePaddlePriceId('planning-bord', 'ENT', 'year'),
  }
}

export function normalizeProductSlug(slug: string): ProductSlug | null {
  const s = slug.trim().toLowerCase()
  if (s === 'stockbill') return 'stockbill'
  if (s === 'planning-bord' || s === 'the-planning-bord') return 'planning-bord'
  return null
}

export function getPlansForProduct(slug: ProductSlug): PlanDefinition[] {
  return PLAN_CATALOG[slug]
}

export function getPlanDefinition(
  productSlug: ProductSlug,
  planCode: string
): PlanDefinition | null {
  const code = planCode.trim().toUpperCase()
  return PLAN_CATALOG[productSlug].find((p) => p.planCode === code) ?? null
}

export function getPlanSeats(productSlug: ProductSlug, planCode: PlanCode): number {
  const seats = PLAN_SEATS[productSlug][planCode]
  if (typeof seats !== 'number') {
    throw new Error(`Missing seat count for ${productSlug}:${planCode}`)
  }
  return seats
}

export interface ComputedPrice {
  amount: number
  currency: Currency
  interval: BillingInterval
  model: BillingModel
  isFounding: boolean
  regularAmount?: number
}

export function computeExpectedPrice(params: {
  productSlug: ProductSlug
  planCode: PlanCode
  interval: BillingInterval
  currency: Currency
  foundingRemaining?: number
}): ComputedPrice | null {
  const plan = getPlanDefinition(params.productSlug, params.planCode)
  if (!plan) return null

  const cur = params.currency === 'USD' ? 'usd' : 'npr'

  if (plan.model === 'one-time') {
    if (params.interval !== 'one_time' || !plan.oneTime) return null
    const foundingEligible =
      isFoundingOfferEnabled() &&
      params.currency === 'NPR' &&
      Boolean(plan.foundingOneTime) &&
      (params.foundingRemaining ?? 0) > 0

    if (foundingEligible && plan.foundingOneTime) {
      return {
        amount: plan.foundingOneTime[cur],
        currency: params.currency,
        interval: 'one_time',
        model: 'one-time',
        isFounding: true,
        regularAmount: plan.oneTime[cur],
      }
    }

    return {
      amount: plan.oneTime[cur],
      currency: params.currency,
      interval: 'one_time',
      model: 'one-time',
      isFounding: false,
    }
  }

  // Subscription
  if (params.interval === 'month' && plan.monthly) {
    return {
      amount: plan.monthly[cur],
      currency: params.currency,
      interval: 'month',
      model: 'subscription',
      isFounding: false,
    }
  }

  if (params.interval === 'year' && plan.annual) {
    return {
      amount: plan.annual[cur],
      currency: params.currency,
      interval: 'year',
      model: 'subscription',
      isFounding: false,
    }
  }

  return null
}

export function formatMoney(amount: number, currency: Currency): string {
  if (currency === 'USD') {
    return `$${amount.toLocaleString('en-US')}`
  }
  return `NPR ${amount.toLocaleString('en-IN')}`
}

export function formatBillingSuffix(model: BillingModel, interval: BillingInterval): string {
  if (model === 'one-time' || interval === 'one_time') {
    return 'one-time'
  }
  if (interval === 'year') {
    return 'billed yearly'
  }
  return 'per month'
}

export function getStartingPriceSummary(productSlug: ProductSlug, foundingRemaining = 0): {
  npr: number
  usd: number
  seats: number
  suffix: string
  isFounding: boolean
} {
  const plans = getPlansForProduct(productSlug)
  const first = plans[0]
  if (first.model === 'one-time') {
    const nprPrice = computeExpectedPrice({
      productSlug,
      planCode: first.planCode,
      interval: 'one_time',
      currency: 'NPR',
      foundingRemaining,
    })
    const usdPrice = computeExpectedPrice({
      productSlug,
      planCode: first.planCode,
      interval: 'one_time',
      currency: 'USD',
      foundingRemaining: 0,
    })
    return {
      npr: nprPrice?.amount ?? first.oneTime?.npr ?? 0,
      usd: usdPrice?.amount ?? first.oneTime?.usd ?? 0,
      seats: first.seats,
      suffix: 'one-time',
      isFounding: Boolean(nprPrice?.isFounding),
    }
  }

  return {
    npr: first.monthly?.npr ?? 0,
    usd: first.monthly?.usd ?? 0,
    seats: first.seats,
    suffix: 'per month',
    isFounding: false,
  }
}

export function getFoundingOfferLimit(): number {
  return STOCKBILL_FOUNDING_LIMIT
}
