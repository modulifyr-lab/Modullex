# Modullex — Software Off the Shelf by Modulifyr

Commercial desktop software storefront for Modulifyr (`modullex.modulifyr.com`), distributing **The Planning Bord** and **StockBill**.

Built with Next.js 15 App Router · TypeScript · Custom CSS

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Fill in your SMTP credentials and public storefront variables in .env.local

# 3. Run locally
npm run dev
# → http://localhost:3000

# 4. Type-check & build for production
npx tsc --noEmit
npm run build
npm start
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `SMTP_HOST` | Mail server host (e.g. `mail.modulifyr.com`) |
| `SMTP_PORT` | SMTP port (`587` STARTTLS or `465` SSL) |
| `SMTP_SECURE` | `false` for 587, `true` for 465 |
| `SMTP_USER` | SMTP sender email address |
| `SMTP_PASS` | SMTP account password |
| `NOTIFY_EMAIL` | Destination inbox for order, trial, and recovery requests |
| `NEXT_PUBLIC_BASE_URL` | Canonical public URL (`https://modullex.modulifyr.com`) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | WhatsApp business number (digits with country code, e.g. `9779800000000`) |
| `NEXT_PUBLIC_STOCKBILL_DEMO_URL` | Optional interactive browser demo URL for StockBill |

---

## Updating Products & Screenshots

- Edit `lib/data.ts` to update release version constants, product modules, pricing (`NPR` / `USD`), installer links, and FAQs.
- Place application PNG screenshots in:
  - `/public/screenshots/the-planning-bord/` (`dashboard.png`, `inventory.png`, `purchase-orders.png`, `ledger.png`, `gantt.png`, `crm.png`)
- Product videos and posters go in `/public/videos/`; reference them with `video` in `lib/data.ts`.
  - `/public/screenshots/stockbill/` (`dashboard.png`, `sales.png`, `inventory.png`, `suppliers.png`, `reports.png`)

---

© 2026 Modullex · A division of Modulifyr · Birtamode, Jhapa, Nepal · Sole Proprietor: Rijan Mainali
