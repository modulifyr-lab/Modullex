/**
 * Storefront DB client — Supabase, server-side only, with seeded in-memory fallback.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export interface OrderRow {
  id: string
  product_id: string
  product_codename: string
  order_id: string
  customer_email: string
  customer_name: string
  license_key: string | null
  status: 'active' | 'refunded' | 'revoked'
  created_at: string
}

const SEEDED_DEMO_ORDERS: OrderRow[] = [
  {
    id: 'demo-ord-1',
    product_id: '1',
    product_codename: 'MLX-01',
    order_id: 'MLX-2026-8419',
    customer_email: 'demo@modulifyr.com',
    customer_name: 'Demo Business Owner',
    license_key: 'MLX1-KSH9-482A-77C1-9F2E',
    status: 'active',
    created_at: '2026-11-24T09:30:00.000Z',
  },
  {
    id: 'demo-ord-2',
    product_id: '2',
    product_codename: 'MLX-02',
    order_id: 'MLX-2026-9104',
    customer_email: 'demo@modulifyr.com',
    customer_name: 'Demo Business Owner',
    license_key: 'MLX2-TRP4-190F-88B2-4A7D',
    status: 'active',
    created_at: '2026-12-03T14:15:00.000Z',
  },
]

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

const hasSupabaseConfig =
  Boolean(
    url &&
      key &&
      !url.includes('placeholder') &&
      !url.includes('your-project-ref')
  )

// Persist mock orders across Next.js hot module reloads in dev
const globalForOrders = globalThis as unknown as {
  __modullexOrders?: OrderRow[]
}

function getInMemoryOrders(): OrderRow[] {
  if (!globalForOrders.__modullexOrders) {
    globalForOrders.__modullexOrders = [...SEEDED_DEMO_ORDERS]
  }
  return globalForOrders.__modullexOrders
}

function createMockDb(): SupabaseClient {
  console.warn('[AI Studio] Supabase not configured — using seeded in-memory store')
  const orders = getInMemoryOrders()

  const ordersTable = () => ({
    select: (_cols?: string) => ({
      eq: (col: keyof OrderRow, val: string) => ({
        order: async (
          _orderCol: keyof OrderRow,
          opts?: { ascending?: boolean }
        ) => {
          const filtered = orders.filter((row) => row[col] === val)
          filtered.sort((a, b) =>
            opts?.ascending
              ? a.created_at.localeCompare(b.created_at)
              : b.created_at.localeCompare(a.created_at)
          )
          return { data: filtered, error: null }
        },
        single: async () => {
          const match = orders.find((row) => row[col] === val) ?? null
          return { data: match, error: null }
        },
      }),
    }),
    insert: async (row: Omit<OrderRow, 'id' | 'created_at'>) => {
      orders.unshift({
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...row,
      })
      return { data: null, error: null }
    },
    update: (patch: Partial<OrderRow>) => ({
      eq: async (col: keyof OrderRow, val: string) => {
        for (const row of orders) {
          if (row[col] === val) {
            Object.assign(row, patch)
          }
        }
        return { data: null, error: null }
      },
    }),
  })

  return {
    from: (table: string) => {
      if (table === 'orders') return ordersTable()
      throw new Error(`Mock table not implemented: ${table}`)
    },
  } as unknown as SupabaseClient
}

export const db: SupabaseClient = hasSupabaseConfig
  ? createClient(url!, key!)
  : createMockDb()