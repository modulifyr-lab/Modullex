# Paddle Payments

Modullex uses Paddle Billing v2 as merchant of record for international USD payments. Payments stay safely disabled until the required environment variables are configured.

## Environment variables

Public (safe in browser):
- `NEXT_PUBLIC_PADDLE_ENV` — `sandbox` or `production` (defaults to `production`).
- `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` — client-side token used by Paddle.js on `/pay`.
- `NEXT_PUBLIC_PADDLE_PRICE_STOCKBILL_STD` — StockBill Standard (`STD`, one-time).
- `NEXT_PUBLIC_PADDLE_PRICE_STOCKBILL_PACK` — StockBill Multi-Counter Pack (`PACK`, one-time).
- `NEXT_PUBLIC_PADDLE_PRICE_PB_SINGLE_MONTH` — The Planning Bord Single (`SINGLE`, monthly).
- `NEXT_PUBLIC_PADDLE_PRICE_PB_SINGLE_YEAR` — The Planning Bord Single (`SINGLE`, yearly).
- `NEXT_PUBLIC_PADDLE_PRICE_PB_PRO_MONTH` — The Planning Bord Professional (`PRO`, monthly).
- `NEXT_PUBLIC_PADDLE_PRICE_PB_PRO_YEAR` — The Planning Bord Professional (`PRO`, yearly).
- `NEXT_PUBLIC_PADDLE_PRICE_PB_ENT_MONTH` — The Planning Bord Enterprise (`ENT`, monthly).
- `NEXT_PUBLIC_PADDLE_PRICE_PB_ENT_YEAR` — The Planning Bord Enterprise (`ENT`, yearly).

Server-only (never expose in client code or logs):
- `PADDLE_API_KEY` — Paddle Billing API key used by `POST /api/checkout` to create transactions.
- `PADDLE_WEBHOOK_SECRET` — webhook signing secret (comma-separated values supported for rotation).

## Checkout flow

1. Buyer clicks **Buy** on a product page and submits USD card checkout.
   - If the database, `PADDLE_API_KEY`, `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`, or the selected `NEXT_PUBLIC_PADDLE_PRICE_*` variable is missing, the Buy button is disabled with **Orders opening soon** and `POST /api/checkout` returns HTTP `503`.
2. `POST /api/checkout` creates a `pending_payment` order in Supabase and calls the Paddle Billing API (`POST /transactions`) with the mapped price ID and `custom_data`:
   `{ "product": "<stockbill|planning-bord>", "plan": "<STD|PACK|SINGLE|PRO|ENT>", "billing": "<one_time|month|year>", "order_ref": "<uuid>" }`.
3. The server returns `/pay?_ptxn=txn_...`, and the browser redirects to `/pay`.
4. `/pay` loads Paddle.js v2 from `https://cdn.paddle.com/paddle/v2/paddle.js` using the per-request CSP nonce. Paddle.js reads `_ptxn` automatically and opens the overlay.
   - The client never marks an order paid or issues a licence key.
5. Paddle sends a signed `transaction.completed` webhook to `POST /api/webhooks/paddle`.
   - The webhook verifies `Paddle-Signature`, deduplicates `event_id`, resolves the plan from `custom_data` (falling back to the price ID map), and fulfils the order through the licence server service API.
   - If the plan is missing or unrecognized, the order is saved with status `needs_manual_review` and HTTP `200` is returned so the payment is never lost.

## Switching from sandbox to production

1. In Paddle **Settings → Checkout**, set the default payment link to `https://your-domain/pay`.
2. Create live products/prices matching plan codes (`STD`, `PACK`, `SINGLE`, `PRO`, `ENT`) and a live webhook pointing to `https://your-domain/api/webhooks/paddle` subscribed to `transaction.completed`, `subscription.canceled`, `subscription.past_due`, and `adjustment.created`.
3. Replace all sandbox env vars with live values and set `NEXT_PUBLIC_PADDLE_ENV=production` (or omit it, since `production` is the default).
4. Confirm `GET /api/health` returns `{"status":"ok","missing":[]}` and verify a live test flow end-to-end.
