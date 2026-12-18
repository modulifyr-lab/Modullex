# Modullex — Software Off the Shelf by Modulifyr

Commercial software storefront for Modulifyr. Lives at `modullex.modulifyr.com`.

Built with Next.js 15 · TypeScript · Custom CSS

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp env.example .env.local
# Fill in your cPanel SMTP, Paddle, and Supabase credentials in .env.local

# 3. Run locally
npm run dev
# → http://localhost:3000

# 4. Build for production
npm run build
npm start
```

---

## Environment Variables

| Variable               | Description                                                |
|------------------------|------------------------------------------------------------|
| `SMTP_HOST`            | cPanel mail server (e.g. `mail.modulifyr.com`)             |
| `SMTP_PORT`            | Usually `587` (STARTTLS) or `465` (SSL)                    |
| `SMTP_SECURE`          | `false` for 587, `true` for 465                            |
| `SMTP_USER`            | Full email address (e.g. `noreply@modulifyr.com`)          |
| `SMTP_PASS`            | cPanel email account password                              |
| `NOTIFY_EMAIL`         | Where to receive waitlist and contact notifications        |
| `NEXT_PUBLIC_BASE_URL` | Public URL (e.g. `https://modullex.modulifyr.com`)         |

---

## Adding or Editing Software

Edit `lib/data.ts` to add products, pricing tiers, specs, demo walkthroughs, and FAQs in one central place.

---

© 2026 Modullex · A division of Modulifyr · Birtamode, Jhapa, Nepal · Sole Proprietor: Rijan Mainali
