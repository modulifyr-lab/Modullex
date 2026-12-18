import type { Product, PricingModel, ProductFaq } from './types'

export const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL ?? 'https://modullex.modulifyr.com'

export const MODEL_COLORS: Record<PricingModel, string> = {
  Freemium: '#2fb8c8',
  'One-time': '#f5b52e',
  Subscription: '#ef4444',
}

export const PRODUCTS: Product[] = [
  {
    id: '1',
    slug: 'koshi-ledger',
    codename: 'MLX-01',
    name: 'Koshi Ledger',
    tagline: 'Offline-first desktop invoicing, VAT billing, and stock ledger built for teams.',
    description:
      'Fast local-first accounting, thermal receipt printing, and BS/AD fiscal reporting with zero cloud lock-in.',
    longDescription:
      'Koshi Ledger is engineered for retail shops, distributors, and independent studios that refuse to depend on sluggish browser tabs. All invoices, inventory movements, and party ledgers live locally in an encrypted SQLite vault with optional end-to-end encrypted sync across machines.',
    category: 'Business & Finance',
    status: 'available',
    pricingModel: 'One-time',
    startingPrice: '$49',
    platforms: ['Desktop'],
    version: 'v2.4.1',
    previewVariant: 'analytics',
    galleryImages: [
      { label: 'Daily Ledger & Cashflow', variant: 'analytics' },
      { label: 'Quick POS & Invoice Entry', variant: 'workspace' },
      { label: 'Sync & Backup Console', variant: 'sync' },
    ],
    highlights: [
      {
        title: '100% Offline Capable',
        description:
          'Create bills, scan barcodes, and reconcile stock even when the internet drops.',
      },
      {
        title: 'BS + AD Dual Calendar',
        description:
          'Native Bikram Sambat and Gregorian date switching with automatic fiscal-year rollovers.',
      },
      {
        title: 'Instant Thermal & A4 PDF',
        description:
          'Print 80mm POS receipts or clean branded PDF invoices in a single keystroke.',
      },
      {
        title: 'Encrypted Local Vault',
        description:
          'Your financial records remain on your hardware with one-click USB or cloud snapshots.',
      },
    ],
    tiers: [
      {
        id: 'koshi-solo',
        name: 'Single Seat License',
        price: '$49',
        nprPrice: 'NPR 6,500',
        billingLabel: 'One-time payment · Own permanently',
        badge: 'Most Popular',
        description: 'Full desktop application for 1 business location and up to 2 machines.',
        features: [
          'Permanent offline license key',
          'Unlimited invoices, parties & SKUs',
          'All v2.x feature & security updates',
          'Email & WhatsApp onboarding support',
        ],
        ctaLabel: 'Buy Solo License',
      },
      {
        id: 'koshi-team',
        name: 'Multi-Counter Pack',
        price: '$119',
        nprPrice: 'NPR 15,800',
        billingLabel: 'One-time payment · Up to 5 machines',
        description: 'Multi-terminal LAN sync and role permissions for growing storefronts.',
        features: [
          '5 machine activations included',
          'Real-time local network counter sync',
          'Priority custom invoice template setup',
          'Dedicated migration assistance',
        ],
        ctaLabel: 'Buy Team Pack',
      },
    ],
    specs: [
      { label: 'Supported OS', value: 'Windows 10/11 (x64), macOS 13+ (Universal), Linux (AppImage)' },
      { label: 'Storage Engine', value: 'Embedded SQLite WAL with AES-256 export' },
      { label: 'Memory Footprint', value: '~85 MB idle · Native binary' },
      { label: 'Printers', value: 'ESC/POS 58mm/80mm thermal & standard A4/A5' },
      { label: 'License Activation', value: 'Offline-verified key · No monthly check-in' },
    ],
    faq: [
      {
        question: 'Does Koshi Ledger require an active internet connection?',
        answer:
          'No. After one-time key activation (or offline activation file), every billing, inventory, and reporting feature runs completely offline.',
      },
      {
        question: 'Can I pay via eSewa, Khalti, or Fonepay?',
        answer:
          'Yes. Nepalese businesses can settle in NPR via eSewa, Khalti, Fonepay, or ConnectIPS, and international buyers can pay in USD via card.',
      },
    ],
    demoSummary:
      'Step through a live POS invoice flow, BS/AD fiscal switch, and automated stock deduction inside Koshi Ledger.',
    demoSteps: [
      {
        title: '01 · Instant Ledger Overview',
        caption: 'Monitor daily cashflow, receivables, and low-stock alerts in one distraction-free view.',
        variant: 'analytics',
      },
      {
        title: '02 · Keyboard-First Billing',
        caption: 'Create VAT-compliant invoices in under 4 seconds with barcode scan and shortcut keys.',
        variant: 'workspace',
      },
      {
        title: '03 · Automated Encrypted Sync',
        caption: 'Mirror counter backups across LAN or encrypted cloud buckets without third-party lock-in.',
        variant: 'sync',
      },
    ],
    downloads: [
      {
        os: 'Windows (x64)',
        fileName: 'KoshiLedger-Setup-2.4.1.exe',
        size: '64.2 MB',
        sha256: '8f4c1a9e7b2d44e1098c5b6a12d93c4f7a8b1234',
      },
      {
        os: 'macOS (Universal)',
        fileName: 'KoshiLedger-2.4.1-universal.dmg',
        size: '71.8 MB',
        sha256: '3d91b7c2e41f88a25610bc77e45f1289a01c4567',
      },
      {
        os: 'Linux (AppImage)',
        fileName: 'KoshiLedger-2.4.1-x86_64.AppImage',
        size: '68.5 MB',
        sha256: '5a77e012b49d33f1c884a2019f66de31b2209876',
      },
    ],
    changelog: [
      {
        version: 'v2.4.1',
        date: '2026-11-18',
        notes: [
          'Added BS 2083/84 fiscal year rollover presets and VAT annex export.',
          'Improved 80mm thermal printer cut-delay compatibility on Epson TM-T82.',
          'Reduced cold startup time on Windows 11 by 28%.',
        ],
      },
      {
        version: 'v2.3.0',
        date: '2026-09-04',
        notes: [
          'Introduced encrypted LAN multi-counter synchronization.',
          'Added barcode batch import via CSV.',
        ],
      },
    ],
    downloadFileName: 'KoshiLedger-Setup-2.4.1.exe',
    maxActivations: 2,
  },
  {
    id: '2',
    slug: 'tracepane',
    codename: 'MLX-02',
    name: 'TracePane',
    tagline: 'Keyboard-driven HTTP, WebSocket, and webhook workbench for developers.',
    description:
      'Zero-telemetry API inspector with local Git-friendly collections, diffing, and deterministic mock replay.',
    longDescription:
      'TracePane strips away account walls and bloated cloud workspaces. Store collections as plain YAML files right inside your repository, inspect live webhook payloads, and benchmark endpoints natively at 120fps.',
    category: 'Developer Tools',
    status: 'available',
    pricingModel: 'Freemium',
    startingPrice: 'Free',
    platforms: ['Desktop', 'Web'],
    version: 'v1.8.0',
    previewVariant: 'terminal',
    galleryImages: [
      { label: 'Request & Diff Inspector', variant: 'terminal' },
      { label: 'Collection Runner', variant: 'workspace' },
      { label: 'Webhook Tunnel View', variant: 'sync' },
    ],
    highlights: [
      {
        title: 'Plain-Text Git Collections',
        description:
          'Commit API suites alongside your codebase—zero proprietary cloud sync required.',
      },
      {
        title: 'Local Webhook Catcher',
        description:
          'Inspect Paddle, Stripe, or custom webhook signatures locally with instant replay.',
      },
      {
        title: 'Sub-10ms Cold Start',
        description:
          'Lightweight runtime built for speed so you never wait on a workspace spinner.',
      },
      {
        title: 'Response Schema Diffs',
        description:
          'Spot breaking JSON field changes between staging and production immediately.',
      },
    ],
    tiers: [
      {
        id: 'tracepane-core',
        name: 'Community Core',
        price: '$0',
        nprPrice: 'Free Forever',
        billingLabel: 'Freemium · No account required',
        description: 'Unlimited local requests, YAML collections, and JSON/GraphQL inspection.',
        features: [
          'Unlimited local workspaces & environments',
          'REST, GraphQL & WebSocket client',
          'cURL & OpenAPI 3.1 import/export',
          'Zero telemetry or forced login',
        ],
        ctaLabel: 'Download Free Core',
      },
      {
        id: 'tracepane-pro',
        name: 'Pro Workbench',
        price: '$29',
        nprPrice: 'NPR 3,850',
        billingLabel: 'One-time upgrade · Permanent Pro unlock',
        badge: 'Developer Choice',
        description: 'Unlocks automated load bursts, response diffing, and local webhook replay.',
        features: [
          'Side-by-side response & header diffing',
          'CI CLI runner for GitHub Actions',
          'Encrypted secret vault sharing',
          '3 machine activations included',
        ],
        ctaLabel: 'Unlock Pro ($29)',
      },
    ],
    specs: [
      { label: 'Supported Platforms', value: 'macOS, Windows, Linux + Browser Companion' },
      { label: 'Protocols', value: 'HTTP/1.1, HTTP/2, HTTP/3, WS, SSE, gRPC (beta)' },
      { label: 'Collection Format', value: 'Open YAML (.tracepane.yaml) + OpenAPI 3.1' },
      { label: 'CLI Compatibility', value: 'Linux x64 / arm64, macOS, Windows PowerShell' },
      { label: 'Telemetry', value: 'Zero outbound analytics' },
    ],
    faq: [
      {
        question: 'Is the free tier time-limited?',
        answer:
          'Never. Community Core is free permanently with unlimited collections and no account requirement.',
      },
      {
        question: 'Can my team share Pro collections via Git?',
        answer:
          'Yes. Every workspace serializes cleanly to diff-friendly YAML files with optional encrypted environment overlays.',
      },
    ],
    demoSummary:
      'Explore TracePane’s split request/response diffing, YAML collection browser, and instant webhook replay.',
    demoSteps: [
      {
        title: '01 · Split Diff & Payload View',
        caption: 'Compare live production responses against local snapshots with syntax-highlighted diffs.',
        variant: 'terminal',
      },
      {
        title: '02 · Repository-Native Suites',
        caption: 'Edit requests directly as plain YAML files and run them from both GUI and CLI.',
        variant: 'workspace',
      },
      {
        title: '03 · Webhook Signature Replay',
        caption: 'Capture signed webhook payloads and re-fire them against localhost:3000 in one click.',
        variant: 'sync',
      },
    ],
    downloads: [
      {
        os: 'macOS (Universal)',
        fileName: 'TracePane-1.8.0-universal.dmg',
        size: '42.4 MB',
        sha256: '1b90e3f28a45c7d0e1123a8b90c44d2e77fa1023',
      },
      {
        os: 'Windows (x64)',
        fileName: 'TracePane-Setup-1.8.0.exe',
        size: '39.8 MB',
        sha256: '7c22d1a08f3b5519e4a1c82b039d4471a20e8891',
      },
      {
        os: 'Linux (CLI + AppImage)',
        fileName: 'TracePane-1.8.0-x86_64.AppImage',
        size: '41.1 MB',
        sha256: '4e61c9d83b2a7701f3e59d2a18bc7041f99a3210',
      },
    ],
    changelog: [
      {
        version: 'v1.8.0',
        date: '2026-12-02',
        notes: [
          'Added one-click Paddle & Stripe HMAC webhook signature verification.',
          'Introduced split JSON schema diff highlights between environments.',
        ],
      },
      {
        version: 'v1.7.2',
        date: '2026-10-14',
        notes: [
          'Added OpenAPI 3.1 YAML import with automatic environment variable extraction.',
        ],
      },
    ],
    downloadFileName: 'TracePane-1.8.0-universal.dmg',
    maxActivations: 3,
  },
  {
    id: '3',
    slug: 'pulsegrid-ops',
    codename: 'MLX-03',
    name: 'PulseGrid Ops',
    tagline: 'Unified uptime, SSL, and cron heartbeat monitoring for lean engineering teams.',
    description:
      'Multi-region endpoint checks, instant Discord/Email alerts, and clean public status pages without per-seat inflation.',
    longDescription:
      'PulseGrid Ops monitors your APIs, background workers, and TLS certificates across 6 global regions. Designed with predictable flat-tier pricing so adding teammates or new client endpoints never triggers surprise invoices.',
    category: 'Infrastructure',
    status: 'beta',
    pricingModel: 'Subscription',
    startingPrice: '$12/mo',
    platforms: ['Web', 'Mobile'],
    version: 'v0.9.4-beta',
    previewVariant: 'sync',
    galleryImages: [
      { label: 'Multi-Region Latency Matrix', variant: 'sync' },
      { label: 'Incident Timeline & Alerts', variant: 'analytics' },
      { label: 'Public Status Page Builder', variant: 'workspace' },
    ],
    highlights: [
      {
        title: '30-Second Probe Intervals',
        description:
          'Detect degraded API latency or 5xx spikes before your customers notice.',
      },
      {
        title: 'Cron & Queue Heartbeats',
        description:
          'Get alerted the moment a scheduled backup or billing job fails to check in.',
      },
      {
        title: 'Branded Status Pages',
        description:
          'Publish fast dark/light incident boards on your own custom domain.',
      },
      {
        title: 'Flat Team Pricing',
        description:
          'Invite up to 10 operators on every plan with zero per-seat surcharges.',
      },
    ],
    tiers: [
      {
        id: 'pulse-starter',
        name: 'Studio Plan',
        price: '$12/mo',
        nprPrice: 'NPR 1,600/mo',
        billingLabel: 'Monthly or $115/yr · Cancel anytime',
        badge: 'Early Beta Access',
        description: '25 monitors, 1-minute checks, SSL alerts, and 2 custom status pages.',
        features: [
          '25 HTTP/TCP/Heartbeat monitors',
          'Email, Slack, Discord & Webhook alerts',
          '2 custom-domain status pages',
          'Up to 10 team members included',
        ],
        ctaLabel: 'Activate Studio Beta',
      },
      {
        id: 'pulse-scale',
        name: 'Scale Cluster',
        price: '$29/mo',
        nprPrice: 'NPR 3,850/mo',
        billingLabel: 'Monthly or $280/yr · Priority SLA',
        description: '120 monitors, 30-second probes, and 365-day latency retention.',
        features: [
          '120 monitors across 6 regions',
          '30-second check frequency',
          '365-day p95/p99 latency archive',
          'Dedicated onboarding via Modulifyr',
        ],
        ctaLabel: 'Activate Scale Beta',
      },
    ],
    specs: [
      { label: 'Probe Regions', value: 'Singapore, Mumbai, Frankfurt, Virginia, Tokyo, Sydney' },
      { label: 'Check Types', value: 'HTTP(S) JSON assert, TCP port, DNS, SSL expiry, Cron ping' },
      { label: 'Alert Channels', value: 'SMTP, Slack, Discord, Telegram, Signed Webhooks' },
      { label: 'Mobile Access', value: 'Responsive PWA + iOS/Android push alerts' },
      { label: 'Data Retention', value: '90 days (Studio) · 365 days (Scale)' },
    ],
    faq: [
      {
        question: 'Why is PulseGrid Ops subscription-based instead of one-time?',
        answer:
          'Continuous 24/7 distributed probing, alert delivery, and status-page hosting require ongoing multi-region server infrastructure.',
      },
      {
        question: 'When does PulseGrid Ops leave Beta?',
        answer:
          'General availability is scheduled following our multi-region heartbeat stress audit. Beta operators keep their locked launch rate.',
      },
    ],
    demoSummary:
      'Preview live probe latency graphs, cron heartbeat checks, and automatic incident status publishing.',
    demoSteps: [
      {
        title: '01 · Global Probe Matrix',
        caption: 'Track p50/p95 response times across 6 regions with instant outage confirmation.',
        variant: 'sync',
      },
      {
        title: '02 · Alert Routing & Digests',
        caption: 'Route critical SSL or cron failures straight to Slack, Discord, or email.',
        variant: 'analytics',
      },
      {
        title: '03 · Zero-Bloat Status Page',
        caption: 'Keep users informed on your own domain with dark/light theme parity.',
        variant: 'workspace',
      },
    ],
    downloads: [
      {
        os: 'Web Cloud Console',
        fileName: 'PulseGrid-Agent-CLI-0.9.4.tar.gz',
        size: '12.1 MB',
        sha256: '2f88c1a7e490d11b3c44e920a18b773c44d19012',
      },
    ],
    changelog: [
      {
        version: 'v0.9.4-beta',
        date: '2026-12-10',
        notes: [
          'Added Mumbai and Singapore probe clusters with sub-40ms South Asia checks.',
          'Added signed webhook payloads for PagerDuty and Discord threads.',
        ],
      },
    ],
    maxActivations: 10,
  },
  {
    id: '4',
    slug: 'fieldnote-sync',
    codename: 'MLX-04',
    name: 'FieldNote',
    tagline: 'Structured markdown workspace and SOP library for technical teams.',
    description:
      'Fast offline notes, release checklists, and client runbooks with instant Cmd+K search across desktop and mobile.',
    longDescription:
      'FieldNote pairs the speed of plain Markdown files with structured checklists, version snapshots, and clean read-only client shares—without turning your notes into a slow database.',
    category: 'Productivity',
    status: 'upcoming',
    pricingModel: 'One-time',
    startingPrice: '$24',
    platforms: ['Desktop', 'Mobile'],
    version: 'v0.7.0-alpha',
    previewVariant: 'workspace',
    galleryImages: [
      { label: 'Focus Markdown Editor', variant: 'workspace' },
      { label: 'Command Palette Search', variant: 'terminal' },
      { label: 'Encrypted Vault Sync', variant: 'sync' },
    ],
    highlights: [
      {
        title: 'Instant Cmd+K Index',
        description:
          'Search 10,000+ local markdown runbooks and code snippets in under 15 milliseconds.',
      },
      {
        title: 'Executable Checklists',
        description:
          'Turn deployment runbooks into repeatable step-by-step release sessions.',
      },
      {
        title: 'Mobile Companion',
        description:
          'Capture quick voice or text notes on the go and sync straight to your vault.',
      },
      {
        title: 'Zero Vendor Lock-in',
        description:
          'Every document stays standard Markdown (.md) in folders you own.',
      },
    ],
    tiers: [
      {
        id: 'fieldnote-early',
        name: 'Early Access Reservation',
        price: '$24',
        nprPrice: 'NPR 3,200 (est.)',
        billingLabel: 'One-time payment · Early-bird reservation',
        badge: 'Upcoming Release',
        description: 'Reserve launch access and lock in early-bird one-time pricing.',
        features: [
          'Desktop + Mobile companion license',
          'Local folder & Git sync engine',
          'Encrypted peer-to-peer vault sync',
          'Priority alpha build access',
        ],
        ctaLabel: 'Reserve Early Access',
      },
    ],
    specs: [
      { label: 'Target Platforms', value: 'macOS, Windows, Linux, iOS, Android' },
      { label: 'File Format', value: '100% standard CommonMark + Frontmatter' },
      { label: 'Search Engine', value: 'Local Tantivy full-text index' },
      { label: 'Sync Option', value: 'iCloud, Syncthing, Git, or Modullex Relay' },
    ],
    faq: [
      {
        question: 'When will FieldNote ship?',
        answer:
          'FieldNote is currently in internal dogfooding. Join the waitlist or reserve early access to receive notification on first release.',
      },
      {
        question: 'Will my notes be trapped in a proprietary database?',
        answer:
          'No. FieldNote reads and writes plain .md files directly on disk.',
      },
    ],
    demoSummary:
      'Walk through FieldNote’s distraction-free editor, Cmd+K switcher, and structured SOP checklist runner.',
    demoSteps: [
      {
        title: '01 · Pure Markdown Canvas',
        caption: 'Write documentation and technical specs with crisp typography and zero toolbar clutter.',
        variant: 'workspace',
      },
      {
        title: '02 · Sub-15ms Command Search',
        caption: 'Jump to any heading, tag, or code snippet from anywhere using Cmd+K.',
        variant: 'terminal',
      },
      {
        title: '03 · Cross-Device Vault Sync',
        caption: 'Keep desktop and mobile vaults aligned over end-to-end encrypted relay.',
        variant: 'sync',
      },
    ],
    downloads: [
      {
        os: 'Alpha Preview (macOS / Win)',
        fileName: 'FieldNote-0.7.0-alpha-preview.zip',
        size: '28.4 MB',
        sha256: '9c11a2e40b55712f8831a04d22e91f55a60b1122',
      },
    ],
    changelog: [
      {
        version: 'v0.7.0-alpha',
        date: '2026-12-05',
        notes: [
          'Internal alpha release with Tantivy full-text index and interactive SOP checklists.',
        ],
      },
    ],
    maxActivations: 3,
  },
]

export const GENERAL_FAQS: ProductFaq[] = [
  {
    question: 'How does Modullex licensing work—one-time vs subscription?',
    answer:
      'Software that runs locally on your machine (like Koshi Ledger and TracePane Pro) is sold as a permanent one-time license with no recurring fees. Products requiring continuous multi-region cloud servers (like PulseGrid Ops) use transparent flat-rate subscriptions.',
  },
  {
    question: 'What is included when I buy a one-time license?',
    answer:
      'You receive a permanent license key delivered immediately by email and accessible in your Portal, plus all minor and security updates for that major version and the stated number of machine activations.',
  },
  {
    question: 'Which local and global payment methods are supported?',
    answer:
      'We support Nepalese local payment rails—eSewa, Khalti, Fonepay, and ConnectIPS—in NPR as well as international Visa, Mastercard, and Paddle checkout in USD.',
  },
  {
    question: 'Do your desktop products work offline?',
    answer:
      'Yes. Desktop-first tools are designed to run completely offline after initial activation, keeping your data on your own hardware without forced cloud subscriptions.',
  },
  {
    question: 'What is your refund policy?',
    answer:
      'We offer a 48-hour refund window from purchase time if the software does not match your workflow or environment. Simply email hello@modulifyr.com with your order reference.',
  },
  {
    question: 'Can Modulifyr help install or customize software for our organization?',
    answer:
      'Yes. While Modullex products work right out of the box, Modulifyr offers optional guided installation, invoice template customization, and team onboarding via our Contact page.',
  },
]

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug)
}

export function getProductByPriceId(priceId: string): Product | undefined {
  return PRODUCTS.find(
    (product) =>
      product.paddlePriceId === priceId ||
      product.tiers.some((tier) => tier.paddlePriceId === priceId)
  )
}
