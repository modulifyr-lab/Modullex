# Modulifyr Virtual

Consumer software storefront for Modulifyr. Lives at `virtual.modulifyr.com`.

Built with Next.js 15 · TypeScript · Custom CSS

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Fill in your cPanel SMTP credentials in .env.local

# 3. Run locally
npm run dev
# → http://localhost:3000

# 4. Build for production
npm run build
npm start
```

---

## Environment Variables

| Variable           | Description                                      |
|--------------------|--------------------------------------------------|
| `SMTP_HOST`        | cPanel mail server (e.g. `mail.modulifyr.com`)   |
| `SMTP_PORT`        | Usually `587` (STARTTLS) or `465` (SSL)          |
| `SMTP_SECURE`      | `false` for 587, `true` for 465                  |
| `SMTP_USER`        | Full email address (e.g. `noreply@modulifyr.com`)|
| `SMTP_PASS`        | cPanel email account password                    |
| `NOTIFY_EMAIL`     | Where to receive waitlist notifications           |
| `NEXT_PUBLIC_BASE_URL` | Public URL (e.g. `https://virtual.modulifyr.com`) |

---

## Deploying to Vercel

1. Push to a GitHub repository
2. Import in Vercel dashboard
3. Add all environment variables under Project → Settings → Environment Variables
4. Deploy — Vercel auto-detects Next.js

Add `virtual.modulifyr.com` as a custom domain in Vercel after deployment.

---

## Adding a Real Product

When a product is ready to list, edit `lib/data.ts`:

```ts
{
  id: '4',
  codename: 'PRJ-004',
  category: 'Your Category',
  model: 'One-time',          // 'Freemium' | 'One-time' | 'Subscription'
  description: 'Short description of the product.',
  status: 'live',             // change from 'in-development' to 'live'
}
```

---

## Structure

```
modulifyr-virtual/
├── app/
│   ├── layout.tsx          # Root layout, metadata, fonts
│   ├── page.tsx            # Page assembly
│   ├── globals.css         # All styles (brand tokens + components)
│   └── api/waitlist/
│       └── route.ts        # POST /api/waitlist — email notification
├── components/
│   ├── Nav.tsx
│   ├── Hero.tsx
│   ├── ProductGrid.tsx     # Client component — filter tabs
│   ├── Models.tsx
│   ├── WaitlistSection.tsx # Client component — form + API call
│   └── Footer.tsx
├── lib/
│   ├── types.ts            # Shared TypeScript types
│   └── data.ts             # Product data + model colors
└── .env.local.example      # Copy to .env.local
```

---

Modulifyr · Birtamode, Jhapa, Nepal · Sole Proprietor: Rijan
