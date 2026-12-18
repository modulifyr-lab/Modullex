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
    slug: 'the-planning-bord',
    codename: 'MLX-01',
    name: 'The Planning Bord (ApexTek ERP)',
    tagline:
      'Strictly desktop enterprise ERP—Finance, Inventory, BOM, Gantt Projects, CRM, and HR running locally.',
    description:
      'Enterprise-grade desktop ERP for product, service, and hybrid organizations with an embedded local Express engine, General Ledger, BOM trees, Gantt scheduling, and RBAC.',
    longDescription:
      'The Planning Bord (ApexTek ERP) is a strictly desktop enterprise resource planning system built on Electron, React 19, TypeScript, and an embedded local Express loopback service (127.0.0.1). Designed around the Sleek Obsidian Glass and Crisp Daylight themes, it unifies Executive BI, Inventory & Bill of Materials, Purchase & Sales Orders, Double-Entry General Ledger, Gantt Project Scheduling, 14-day Resource Planning, CRM Kanban Pipelines, and Role-Based Access Control in one local-first Windows application.',
    category: 'Enterprise ERP',
    status: 'available',
    pricingModel: 'One-time',
    startingPrice: '$149',
    platforms: ['Desktop'],
    version: 'v1.4.0',
    repoUrl: 'https://github.com/modulifyr-lab/The-Planning-Bord',
    previewVariant: 'erp',
    galleryImages: [
      { label: 'Executive BI & Financial Trends', variant: 'erp' },
      { label: 'General Ledger & Balanced Journal Grid', variant: 'erp' },
      { label: 'Projects Gantt & Resource Capacity', variant: 'erp' },
    ],
    highlights: [
      {
        title: 'Finance & General Ledger',
        description:
          'Expandable Chart of Accounts, balanced debit/credit journal entries, Invoices & Credit Notes, aging buckets, and offline A4 PDF/CSV exports.',
      },
      {
        title: 'Inventory, BOM & Supply Chain',
        description:
          '30-day velocity tracking, Quick Stock Adjust (Ctrl/Cmd+K), multi-level Bill of Materials cost rollups, supplier scorecards, and PO receipt replenishment.',
      },
      {
        title: 'Projects, Gantt & CRM Pipeline',
        description:
          'Interactive Gantt timelines with task dependencies and critical-path alerts, 14-day staff utilization grid, Quote-to-Sales-Order flow, and drag-and-drop CRM Kanban.',
      },
      {
        title: 'HR, RBAC & Desktop Auto-Updater',
        description:
          'CEO, Manager, Finance, and Employee permission matrix, leave & expense approvals, live local SSE activity stream, and built-in GitHub Releases updater.',
      },
    ],
    tiers: [
      {
        id: 'tpb-single',
        name: 'Single License',
        price: '$149',
        nprPrice: 'NPR 19,800',
        billingLabel: 'One-time payment · 1 Workstation',
        description:
          'Complete ApexTek ERP desktop suite for solo founders or single-workstation operations.',
        features: [
          'Windows NSIS (.exe) & MSI installers',
          'Product-Only, Service-Only, or Hybrid mode',
          'Full Finance, Inventory, BOM & Projects modules',
          'All v1.x updates via in-app desktop updater',
        ],
        ctaLabel: 'Buy Single License',
      },
      {
        id: 'tpb-professional',
        name: 'Professional License',
        price: '$299',
        nprPrice: 'NPR 39,500',
        billingLabel: 'One-time payment · Up to 5 Workstations',
        badge: 'Most Popular',
        description:
          'Built for growing teams needing multi-role RBAC, approval workflows, and onboarding.',
        features: [
          '5 workstation activations included',
          'Full RBAC matrix (CEO, Manager, Finance, Employee)',
          'Leave, expense & PO/SO approval chains',
          'Guided setup & seed CSV import support',
        ],
        ctaLabel: 'Buy Professional License',
      },
      {
        id: 'tpb-enterprise',
        name: 'Enterprise License',
        price: '$599',
        nprPrice: 'NPR 79,500',
        billingLabel: 'One-time payment · Organization-wide',
        description:
          'Organization deployment with custom A4 PDF legal templates, SLA tuning, and priority support.',
        features: [
          'Unlimited internal workstations',
          'Custom A4 invoice, quote & PO branding',
          'Dedicated Modulifyr deployment & migration help',
          'Priority engineering support channel',
        ],
        ctaLabel: 'Buy Enterprise License',
      },
    ],
    specs: [
      { label: 'Runtime Architecture', value: 'Electron Desktop + Embedded Express 5 Loopback (127.0.0.1)' },
      { label: 'Supported OS', value: 'Windows 10 / 11 (x64 NSIS .exe & .msi)' },
      { label: 'Frontend Stack', value: 'React 19, TypeScript, Recharts, jsPDF + AutoTable' },
      { label: 'Themes & Shortcuts', value: 'Obsidian Dark & Crisp Daylight · Ctrl/Cmd+K Command Palette' },
      { label: 'License Tiers', value: 'Single · Professional · Enterprise (in-app setup wizard)' },
    ],
    faq: [
      {
        question: 'Does The Planning Bord require an external cloud database?',
        answer:
          'No. It runs strictly as a desktop application with an embedded local backend and workspace store on your Windows machine, requiring zero external server hosting.',
      },
      {
        question: 'Can we switch between Product, Service, or Hybrid business modes?',
        answer:
          'Yes. During the first-run Setup Wizard (or under Settings -> Maintenance), you can configure Product-Only, Service-Only, or Both Product & Service modes.',
      },
    ],
    downloads: [
      {
        os: 'Windows x64 (NSIS Setup)',
        fileName: 'The.Planning.Bord_1.4.0_x64-setup.exe',
        size: '45.0 MB',
        sha256: 'release-1.40-win-x64-setup',
        downloadUrl:
          'https://github.com/modulifyr-lab/The-Planning-Bord/releases/download/1.40/The.Planning.Bord_1.4.0_x64-setup.exe',
      },
      {
        os: 'Windows x64 (MSI Installer)',
        fileName: 'The.Planning.Bord_1.4.0_x64_en-US.msi',
        size: '61.8 MB',
        sha256: 'release-1.40-win-x64-msi',
        downloadUrl:
          'https://github.com/modulifyr-lab/The-Planning-Bord/releases/download/1.40/The.Planning.Bord_1.4.0_x64_en-US.msi',
      },
    ],
    changelog: [
      {
        version: 'v1.4.0',
        date: '2026-03-01',
        notes: [
          'Introduced jsPDF service for exporting formatted A4 Quotes and Sales Orders.',
          'Added leave request and expense management features with HR/Finance approval workflows.',
          'Enabled Quote-to-Sales-Order conversion with automatic General Ledger posting.',
          'Extended invoice and payment models with client linking and overdue aging reports.',
        ],
      },
      {
        version: 'v1.3.0',
        date: '2026-02-23',
        notes: [
          'Added approval chain integration for SalesOrder and PurchaseOrder creation.',
          'Added purchase and sales return functionality with inventory adjustments.',
          'Added global search keyboard shortcuts, workflows, and scheduled tasks.',
        ],
      },
      {
        version: 'v1.2.0',
        date: '2026-02-13',
        notes: [
          'Added project timeline management with phases and milestones.',
          'Added FinanceOverview API endpoint and dark theme support across modules.',
        ],
      },
    ],
    downloadFileName: 'The.Planning.Bord_1.4.0_x64-setup.exe',
    maxActivations: 5,
  },
  {
    id: '2',
    slug: 'stockbill',
    codename: 'MLX-02',
    name: 'StockBill',
    tagline:
      'Offline-first desktop stock-keeping, POS billing, Customer Khata, and Net Profit manager for shops.',
    description:
      'Local SQLite shop POS and inventory manager with batch/expiry tracking, barcode sticker sheets, split Cash/QR/Credit tenders, Customer Khata aging, and automated backups.',
    longDescription:
      'StockBill is an offline-first desktop stock-keeping and billing manager engineered for retail shops and distributors. Built on Electron, React, and a local SQLite database (`better-sqlite3`) with strict Owner vs. Desk Clerk role permissions, it handles fast POS sales with parked carts, split Cash/QR/Credit payments, VAT & Credit Notes, Cash Shift Z-Reports, 80mm thermal & A4 PDF receipts, Customer Khata aging statements, Supplier invoice settlements, Operating Expenses, and verified one-click SQLite backup & restore.',
    category: 'Inventory & POS Billing',
    status: 'available',
    pricingModel: 'One-time',
    startingPrice: '$39',
    platforms: ['Desktop'],
    version: 'v0.10.2',
    repoUrl:
      'https://github.com/Mainali1/StockBill-Stock-inventory-billing-system',
    previewImage: '/screenshots/stockbill/dashboard.png',
    previewVariant: 'stockbill',
    galleryImages: [
      {
        label: 'Owner Dashboard & Restock Alerts',
        src: '/screenshots/stockbill/dashboard.png',
        variant: 'stockbill',
      },
      {
        label: 'POS Sales, Split Tenders & Receipts',
        src: '/screenshots/stockbill/sales.png',
        variant: 'stockbill',
      },
      {
        label: 'Inventory, Batch/Expiry & Barcodes',
        src: '/screenshots/stockbill/inventory.png',
        variant: 'stockbill',
      },
      {
        label: 'Suppliers & Payable Settlement',
        src: '/screenshots/stockbill/suppliers.png',
        variant: 'stockbill',
      },
      {
        label: 'Profit, Expenses & Stock Reports',
        src: '/screenshots/stockbill/reports.png',
        variant: 'stockbill',
      },
    ],
    highlights: [
      {
        title: 'POS Sales, Returns & Cash Shifts',
        description:
          'Scan or pick items, park & resume carts locally, split Cash/QR/Credit tenders, process Credit Notes, and print 80mm thermal receipts, A4 PDFs, or Z-Reports.',
      },
      {
        title: 'Batch/Expiry & Barcode Sheets',
        description:
          'Track cost, price, reorder levels, batch numbers, and expiry dates with CSV import, SQLite stock adjustments, and printable A4 SVG barcode sticker sheets.',
      },
      {
        title: 'Customer Khata & Supplier Ledger',
        description:
          'Track customer credit receivables across 0-15d, 16-30d, and 30+d aging buckets, print date-range A4 Account Statements, and settle oldest unpaid supplier invoices first.',
      },
      {
        title: 'Owner vs Desk Clerk RBAC & Backups',
        description:
          'Protect profit margins, supplier dues, and operating expenses behind Owner permissions with an immutable audit log and one-click verified SQLite backup & restore.',
      },
    ],
    tiers: [
      {
        id: 'stockbill-shop',
        name: 'Shop Single-Terminal',
        price: '$39',
        nprPrice: 'NPR 5,200',
        billingLabel: 'One-time payment · 1 Shop / 2 Machines',
        badge: 'Most Popular',
        description:
          'Full offline desktop StockBill license for Windows, macOS, or Linux.',
        features: [
          'Windows (.exe), macOS (.dmg) & Linux (.AppImage)',
          'Unlimited products, sales, Khata & supplier ledgers',
          '80mm thermal, A4 PDF & barcode sticker printing',
          'Automated SQLite backup & GitHub Releases auto-updater',
        ],
        ctaLabel: 'Buy Shop License',
      },
      {
        id: 'stockbill-multi',
        name: 'Multi-Branch / Setup Pack',
        price: '$89',
        nprPrice: 'NPR 11,800',
        billingLabel: 'One-time payment · Up to 5 Terminals',
        description:
          'For multi-counter retail shops with guided CSV catalog import and printer setup.',
        features: [
          'Up to 5 shop terminal activations',
          'Owner + Desk Clerk staff accounts & audit log',
          'Guided thermal printer & barcode sheet setup',
          'Priority onboarding via WhatsApp & Email',
        ],
        ctaLabel: 'Buy Multi-Terminal Pack',
      },
    ],
    specs: [
      { label: 'Supported OS', value: 'Windows x64 (.exe), macOS Apple Silicon (.dmg), Linux (.AppImage)' },
      { label: 'Database Engine', value: 'Local SQLite (better-sqlite3) with prepared statements & WAL backup' },
      { label: 'Security & Roles', value: 'Context-isolated Electron sandbox, bcrypt hashes, Owner vs Desk Clerk RBAC' },
      { label: 'Printing Support', value: 'A4 PDF invoices, 80mm thermal receipts, Z-Reports, A4 SVG barcode sheets' },
      { label: 'Updates', value: 'Built-in GitHub Releases auto-updater' },
    ],
    faq: [
      {
        question: 'Does StockBill work without internet at my shop counter?',
        answer:
          'Yes. StockBill stores everything in a local SQLite database on your computer and requires zero internet connection for billing, inventory, Khata, or printing.',
      },
      {
        question: 'Can my cashier see my purchase cost or net profit?',
        answer:
          'No. Desk Clerk accounts can bill customers and check selling prices/stock quantities, while cost prices, profit margins, supplier dues, and operating expenses are restricted to the Owner role.',
      },
    ],
    downloads: [
      {
        os: 'Windows x64 (NSIS Setup)',
        fileName: 'StockBill-0.10.2-win-x64.exe',
        size: '89.5 MB',
        sha256: 'release-v0.10.2-win-x64',
        downloadUrl:
          'https://github.com/Mainali1/StockBill-Stock-inventory-billing-system/releases/download/v0.10.2/StockBill-0.10.2-win-x64.exe',
      },
      {
        os: 'macOS Apple Silicon (DMG)',
        fileName: 'StockBill-0.10.2-mac-arm64.dmg',
        size: '107.3 MB',
        sha256: 'release-v0.10.2-mac-arm64',
        downloadUrl:
          'https://github.com/Mainali1/StockBill-Stock-inventory-billing-system/releases/download/v0.10.2/StockBill-0.10.2-mac-arm64.dmg',
      },
      {
        os: 'Linux x86_64 (AppImage)',
        fileName: 'StockBill-0.10.2-linux-x86_64.AppImage',
        size: '116.8 MB',
        sha256: 'release-v0.10.2-linux-x86_64',
        downloadUrl:
          'https://github.com/Mainali1/StockBill-Stock-inventory-billing-system/releases/download/v0.10.2/StockBill-0.10.2-linux-x86_64.AppImage',
      },
    ],
    changelog: [
      {
        version: 'v0.10.2',
        date: '2026-12-14',
        notes: [
          'Maintenance and release stability update across Windows, macOS, and Linux installers.',
          'Includes full Khata aging buckets, split Cash/QR/Credit tenders, and Cash Shift Z-Reports.',
        ],
      },
      {
        version: 'v0.10.1',
        date: '2026-12-12',
        notes: [
          'Updated packaged auto-updater metadata and verified SQLite backup/restore checks.',
        ],
      },
      {
        version: 'v0.10.0',
        date: '2026-12-11',
        notes: [
          'Added Cash Shifts & Z-Reports, Operating Expenses ledger, Credit Notes, and Staff Activity Audit Log.',
        ],
      },
    ],
    downloadFileName: 'StockBill-0.10.2-win-x64.exe',
    maxActivations: 2,
  },
]

export const GENERAL_FAQS: ProductFaq[] = [
  {
    question: 'What software does Modullex currently sell?',
    answer:
      'Modullex currently distributes two desktop products built in-house: The Planning Bord (ApexTek ERP) for organizations and StockBill for retail shop inventory, POS billing, and Customer Khata.',
  },
  {
    question: 'Do The Planning Bord and StockBill run offline?',
    answer:
      'Yes. Both applications are packaged as standalone Electron desktop apps with local storage (embedded local Express loopback in The Planning Bord and local SQLite in StockBill), so daily operations never depend on internet uptime.',
  },
  {
    question: 'Which operating systems are supported?',
    answer:
      'The Planning Bord ships for Windows x64 (.exe and .msi). StockBill ships for Windows x64 (.exe), macOS Apple Silicon (.dmg), and Linux x86_64 (.AppImage).',
  },
  {
    question: 'Which local and global payment methods are supported?',
    answer:
      'Nepalese buyers can pay in NPR via eSewa, Khalti, Fonepay, or ConnectIPS, and international buyers can pay in USD via Visa, Mastercard, or Paddle.',
  },
  {
    question: 'How do software updates and refunds work?',
    answer:
      'Both apps include built-in GitHub Releases auto-updaters. Purchases include a 48-hour refund window if the software does not fit your workflow—email hello@modulifyr.com with your order ID.',
  },
  {
    question: 'Can Modulifyr help install or migrate our existing catalog?',
    answer:
      'Yes. Both apps support CSV data imports, and Modulifyr provides optional guided installation, barcode/thermal printer setup, and team onboarding via our Contact page.',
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
