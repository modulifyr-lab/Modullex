/**
 * Storefront DB client — Supabase, server-side only.
 *
 * This only stores ORDERS — what was bought, by whom, with what license key.
 * Activation tracking, machine management, and validation live in the
 * separate Modulifyr Licensing service.
 *
 * Schema (run in Supabase SQL editor):
 *
 *   CREATE TABLE orders (
 *     id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *     product_id       TEXT NOT NULL,
 *     product_codename TEXT NOT NULL,
 *     order_id         TEXT NOT NULL UNIQUE,   -- Paddle transaction ID  e.g. txn_xxx
 *     customer_email   TEXT NOT NULL,
 *     customer_name    TEXT NOT NULL DEFAULT '',
 *     license_key      TEXT,                   -- populated after licensing service responds
 *     status           TEXT NOT NULL DEFAULT 'active'
 *                      CHECK (status IN ('active', 'refunded', 'revoked')),
 *     created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
 *   );
 *
 *   CREATE INDEX orders_email_idx    ON orders (customer_email);
 *   CREATE INDEX orders_order_id_idx ON orders (order_id);
 *
 *   -- Deny direct browser access — only server routes use service role key
 *   ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
 *   CREATE POLICY "deny_all" ON orders FOR ALL USING (false);
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

if (process.env.NODE_ENV === 'production' && (!url || !key)) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set')
}

export const db = createClient(
  url ?? 'https://placeholder.supabase.co',
  key ?? 'placeholder'
)

export interface OrderRow {
  id:              string
  product_id:      string
  product_codename: string
  order_id:        string
  customer_email:  string
  customer_name:   string
  license_key:     string | null
  status:          'active' | 'refunded' | 'revoked'
  created_at:      string
}