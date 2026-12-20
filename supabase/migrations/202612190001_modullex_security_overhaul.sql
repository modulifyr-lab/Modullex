-- ─────────────────────────────────────────────────────────────
-- Modullex Security & Fulfilment Overhaul Migration
-- 1. Never store plaintext license keys in storefront database.
-- 2. Enforce unique external_ref, payment_reference, and webhook event_id.
-- 3. Add DB-backed OTP challenges, sessions, rate limits, contact, waitlist.
-- 4. Enable RLS on EVERY table with NO policy for anon/authenticated
--    (service role bypasses RLS; client roles have zero direct access).
-- ─────────────────────────────────────────────────────────────

create extension if not exists pgcrypto;

-- ── Orders table (create if missing, otherwise evolve cleanly) ──────────────
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  external_ref text not null,
  product_slug text not null,
  plan_code text not null,
  billing_model text not null default 'one-time',
  billing_interval text not null default 'one_time',
  seats integer not null default 1,
  status text not null default 'pending_payment',
  amount numeric(12, 2) not null default 0,
  currency text not null default 'NPR',
  payment_method text not null,
  payment_reference text,
  customer_name text not null,
  customer_email text not null,
  business_name text,
  phone text,
  license_id text,
  key_last4 text,
  expires_at timestamptz,
  updates_until timestamptz,
  paddle_transaction_id text,
  paddle_subscription_id text,
  paddle_customer_id text,
  paddle_price_id text,
  rejection_reason text,
  fulfilment_error text,
  is_founding boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by text
);

-- Ensure columns exist on legacy deployments
alter table public.orders add column if not exists external_ref text;
alter table public.orders add column if not exists product_slug text;
alter table public.orders add column if not exists plan_code text;
alter table public.orders add column if not exists billing_model text not null default 'one-time';
alter table public.orders add column if not exists billing_interval text not null default 'one_time';
alter table public.orders add column if not exists seats integer not null default 1;
alter table public.orders add column if not exists status text not null default 'pending_payment';
alter table public.orders add column if not exists amount numeric(12, 2) not null default 0;
alter table public.orders add column if not exists currency text not null default 'NPR';
alter table public.orders add column if not exists payment_method text not null default 'bank';
alter table public.orders add column if not exists payment_reference text;
alter table public.orders add column if not exists customer_name text not null default '';
alter table public.orders add column if not exists customer_email text not null default '';
alter table public.orders add column if not exists business_name text;
alter table public.orders add column if not exists phone text;
alter table public.orders add column if not exists license_id text;
alter table public.orders add column if not exists key_last4 text;
alter table public.orders add column if not exists expires_at timestamptz;
alter table public.orders add column if not exists updates_until timestamptz;
alter table public.orders add column if not exists paddle_transaction_id text;
alter table public.orders add column if not exists paddle_subscription_id text;
alter table public.orders add column if not exists paddle_customer_id text;
alter table public.orders add column if not exists paddle_price_id text;
alter table public.orders add column if not exists rejection_reason text;
alter table public.orders add column if not exists fulfilment_error text;
alter table public.orders add column if not exists is_founding boolean not null default false;
alter table public.orders add column if not exists updated_at timestamptz not null default now();
alter table public.orders add column if not exists approved_at timestamptz;
alter table public.orders add column if not exists approved_by text;

-- Backfill external_ref from id if null on legacy rows
update public.orders
set external_ref = id::text
where external_ref is null or external_ref = '';

-- Backfill key_last4 from legacy plaintext license_key, then DROP license_key
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'orders'
      and column_name = 'license_key'
  ) then
    execute $q$
      update public.orders
      set key_last4 = right(regexp_replace(license_key, '\s+', '', 'g'), 4)
      where key_last4 is null
        and license_key is not null
        and length(regexp_replace(license_key, '\s+', '', 'g')) >= 4
    $q$;
    alter table public.orders drop column license_key;
  end if;
end $$;

alter table public.orders alter column external_ref set not null;

-- Unique constraints & helpful indexes
create unique index if not exists orders_external_ref_key
  on public.orders (external_ref);

create unique index if not exists orders_payment_reference_unique_idx
  on public.orders (payment_method, lower(btrim(payment_reference)))
  where payment_reference is not null and btrim(payment_reference) <> '';

create unique index if not exists orders_paddle_transaction_id_unique_idx
  on public.orders (paddle_transaction_id)
  where paddle_transaction_id is not null and btrim(paddle_transaction_id) <> '';

create index if not exists orders_customer_email_idx
  on public.orders (lower(customer_email));

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

-- ── Webhook events deduplication table ──────────────────────────────────────
create table if not exists public.webhook_events (
  event_id text primary key,
  provider text not null default 'paddle',
  event_type text not null,
  status text not null default 'processing',
  processed_at timestamptz not null default now()
);

-- ── Email OTP challenges ────────────────────────────────────────────────────
create table if not exists public.otp_challenges (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  purpose text not null check (purpose in ('account', 'admin')),
  code_hash text not null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists otp_challenges_email_purpose_idx
  on public.otp_challenges (lower(email), purpose, created_at desc);

-- ── Sessions table ──────────────────────────────────────────────────────────
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  email text not null,
  scope text not null check (scope in ('account', 'admin')),
  csrf_token text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_expires_idx on public.sessions (expires_at);

-- ── Shared DB-backed rate limiting ──────────────────────────────────────────
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 1,
  window_start timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.check_rate_limit(
  p_key text,
  p_max integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.rate_limits%rowtype;
begin
  insert into public.rate_limits (key, count, window_start, updated_at)
  values (p_key, 1, v_now, v_now)
  on conflict (key) do update
    set count = case
      when public.rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now then 1
      else public.rate_limits.count + 1
    end,
    window_start = case
      when public.rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now then v_now
      else public.rate_limits.window_start
    end,
    updated_at = v_now
  returning * into v_row;

  return v_row.count <= p_max;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- ── Contact & Waitlist records (for audit without leaking PII in logs) ─────
create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  business_name text,
  product text,
  topic text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  product_code text,
  created_at timestamptz not null default now()
);

-- ── Enable RLS on EVERY table with NO anon/authenticated policies ───────────
alter table public.orders enable row level security;
alter table public.webhook_events enable row level security;
alter table public.otp_challenges enable row level security;
alter table public.sessions enable row level security;
alter table public.rate_limits enable row level security;
alter table public.contact_submissions enable row level security;
alter table public.waitlist_entries enable row level security;

revoke all on table public.orders from anon, authenticated;
revoke all on table public.webhook_events from anon, authenticated;
revoke all on table public.otp_challenges from anon, authenticated;
revoke all on table public.sessions from anon, authenticated;
revoke all on table public.rate_limits from anon, authenticated;
revoke all on table public.contact_submissions from anon, authenticated;
revoke all on table public.waitlist_entries from anon, authenticated;
