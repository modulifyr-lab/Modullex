import { CLAIMS, PLANNING_BORD_STATUS } from './claims'
import { getBaseUrl, getWhatsAppNumber } from './config'
import {
  formatPlanSeatsSummary,
  formatProductSeatNumbers,
  normalizeProductSlug,
  type ProductSlug,
} from './pricing'
import type { ComparisonMetric, OperatingSystem, Product, ProductFaq } from './types'

export const BASE_URL = getBaseUrl()

const stockbillPlatforms: OperatingSystem[] = [
  'Windows',
  ...(CLAIMS.stockbillMacBuildConfirmed ? (['macOS'] as const) : []),
  ...(CLAIMS.stockbillLinuxBuildConfirmed ? (['Linux'] as const) : []),
]

const planningBordSummary = CLAIMS.planningBordPortableConfirmed
  ? 'Windows x64 installer and portable build'
  : 'Windows x64 desktop build'

const stockbillPlatformSummary = stockbillPlatforms.join(' · ')

export const TRIAL_EXPLANATION =
  'Every installer includes a 14-day free trial. After 14 days without a license key, the app switches to read-only mode—your records stay viewable, printable, and exportable until you activate a key.'

export const PRODUCTS: Product[] = [
  {
    id: 'planning-bord',
    slug: 'planning-bord',
    name: 'The Planning Bord',
    shortSummary:
      'Local desktop ERP for product, service, and hybrid teams—combining inventory & BOM, purchase/sales orders, general ledger accounting, Gantt projects, CRM pipeline, and HR.',
    longDescription:
      'The Planning Bord is a Windows desktop ERP built with Electron, React 19, TypeScript, Recharts, jsPDF, and an embedded local loopback server (127.0.0.1). It keeps operational records on your computer without requiring cloud hosting.',
    category: 'Desktop ERP & Operations',
    status: PLANNING_BORD_STATUS,
    billingModel: 'subscription',
    platforms: ['Windows'],
    platformSummary: planningBordSummary,
    previewImage: '/screenshots/the-planning-bord/dashboard.png',
    galleryImages: [
      {
        label: 'Owner Dashboard & Stock Alerts',
        src: '/screenshots/the-planning-bord/dashboard.png',
      },
      {
        label: 'Inventory, BOM & Stock Value',
        src: '/screenshots/the-planning-bord/inventory.png',
      },
      {
        label: 'Purchase Orders & Stock Receiving',
        src: '/screenshots/the-planning-bord/purchase-orders.png',
      },
      {
        label: 'General Ledger & Chart of Accounts',
        src: '/screenshots/the-planning-bord/ledger.png',
      },
      {
        label: 'Project Timelines & Dependencies',
        src: '/screenshots/the-planning-bord/gantt.png',
      },
      {
        label: 'CRM Deal Pipeline',
        src: '/screenshots/the-planning-bord/crm.png',
      },
    ],
    video: {
      src: '/videos/planning-bord.mp4',
      poster: '/videos/planning-bord-poster.jpg',
    },
    trialNote: TRIAL_EXPLANATION,
    highlights: [
      {
        title: '1. Executive BI Dashboard',
        description:
          'Reorderable KPI cards, monthly Revenue, Expense, and Net Profit trends, plus a Needs Attention queue.',
      },
      {
        title: '2. Inventory & Bill of Materials',
        description:
          '30-day velocity tracking, quick stock adjust & barcode scan, multi-level BOM tree with rolled-up costs, and supplier scorecard.',
      },
      {
        title: '3. Purchase Orders & Sales Orders',
        description:
          'Procurement and fulfillment with Quote to Sales Order to Invoice conversion and automatic inventory updates.',
      },
      {
        title: '4. Invoices & Credit Notes',
        description:
          'Immutable posted invoice lock for audit safety, partial or full Credit Notes, and formatted A4 PDF and CSV exports.',
      },
      {
        title: '5. General Ledger & Chart of Accounts',
        description:
          'Structured Chart of Accounts paired with balanced Debit/Credit Journal Entries and audited reversals.',
      },
      {
        title: '6. Projects & Interactive Gantt Timeline',
        description:
          'Task dependencies, critical-path scheduling, and a 14-day staff resource capacity grid across active deliverables.',
      },
      {
        title: '7. CRM Kanban Pipeline',
        description:
          'Track opportunities across Lead, Qualified, Proposal, Won, and Lost stages inside the same desktop workspace.',
      },
      {
        title: '8. Employees, Leave & RBAC Matrix',
        description:
          'Role-Based Access Control across CEO, Manager, Finance, and Employee roles plus leave request approvals.',
      },
    ],
    specs: [
      {
        label: 'Desktop Runtime',
        value: 'Windows Desktop (Electron + React 19 + TypeScript)',
      },
      {
        label: 'Local Engine',
        value: 'Embedded local Node.js / Express 5 loopback server (127.0.0.1)',
      },
      {
        label: 'Exports & Reporting',
        value: 'Recharts analytics + A4 PDF & CSV exports via jsPDF',
      },
      {
        label: 'License Model',
        value: 'Monthly or annual subscription (annual equals 10 months)',
      },
      {
        label: 'Seats',
        value: formatPlanSeatsSummary('planning-bord'),
      },
      {
        label: 'After Expiry',
        value: 'Switches to read-only; existing data stays viewable, printable, and exportable',
      },
    ],
    faq: [
      {
        question: 'Does The Planning Bord need cloud hosting or internet access for daily work?',
        answer:
          'No. Daily workflows run locally on Windows via an embedded loopback server (127.0.0.1), keeping your ledger, BOMs, and customer records on your machine.',
      },
      {
        question: 'What happens when a subscription expires or is canceled?',
        answer:
          'The app switches to read-only mode so you can still view, print, and export all of your records. Renewing restores editing immediately.',
      },
      {
        question: 'Can we try The Planning Bord before paying?',
        answer: TRIAL_EXPLANATION,
      },
    ],
  },
  {
    id: 'stockbill',
    slug: 'stockbill',
    name: 'StockBill',
    shortSummary:
      'Offline-first desktop inventory, POS billing, and Customer Khata manager built for retail shops and local merchants—keeps billing when internet drops.',
    longDescription:
      'StockBill is an offline-first desktop POS and shop inventory manager built with TypeScript, Electron, Vite, and a local SQLite database. It includes fast counter billing, batch/expiry tracking, barcode sticker sheets, Customer Khata aging, and Owner vs. Desk Clerk controls.',
    category: 'Retail POS & Shop Billing',
    status: 'available',
    billingModel: 'one-time',
    platforms: stockbillPlatforms,
    platformSummary: stockbillPlatformSummary,
    previewImage: '/screenshots/stockbill/dashboard.png',
    galleryImages: [
      {
        label: 'Owner Dashboard & Restock Alerts',
        src: '/screenshots/stockbill/dashboard.png',
      },
      {
        label: 'POS Billing, Split Tenders & Receipts',
        src: '/screenshots/stockbill/sales.png',
      },
      {
        label: 'Inventory, Batch/Expiry & Barcode Sheets',
        src: '/screenshots/stockbill/inventory.png',
      },
      {
        label: 'Suppliers & Unpaid Bill Settlement',
        src: '/screenshots/stockbill/suppliers.png',
      },
      {
        label: 'Profit, Operating Expenses & Reports',
        src: '/screenshots/stockbill/reports.png',
      },
    ],
    video: {
      src: '/videos/stockbill.mp4',
      poster: '/videos/stockbill-poster.jpg',
    },
    trialNote: TRIAL_EXPLANATION,
    highlights: [
      {
        title: 'POS Billing & Cash Shifts',
        description:
          'Parked and held carts, split Cash / QR / Credit tenders, discounts & VAT, partial/full returns with Credit Notes, and printable end-of-shift Z-Reports.',
      },
      {
        title: 'Invoices, Receipts & Barcodes',
        description:
          '80mm thermal counter receipts, A4 PDF customer invoices, and printable A4 SVG barcode sticker sheets for shelf labeling.',
      },
      {
        title: 'Stock, Batches & Expiry',
        description:
          'Track batch numbers and expiry dates, catch low stock with restock orders, and import catalogs via CSV.',
      },
      {
        title: 'Customer Khata & Suppliers',
        description:
          'Monitor credit receivables across 0-15d, 16-30d, and 30+d overdue aging buckets, print customer statements, and settle oldest unpaid supplier bills first.',
      },
      {
        title: 'Security & SQLite Backups',
        description:
          'Owner vs. Desk Clerk (cashier) role controls hide wholesale cost and profit, lock for 30s after 5 bad logins, log actions immutably, and support SQLite backup/restore.',
      },
    ],
    specs: [
      {
        label: 'Architecture',
        value: 'TypeScript + Electron + Vite + Local SQLite Database',
      },
      {
        label: 'License Model',
        value: 'One-time perpetual license + 12 months of updates (renewable)',
      },
      {
        label: 'Seats',
        value: formatPlanSeatsSummary('stockbill'),
      },
      {
        label: 'Access & Security',
        value: 'Owner vs. Desk Clerk RBAC, 30s lockout after 5 bad logins, immutable audit log',
      },
      {
        label: 'Printing & Labels',
        value: '80mm thermal counter receipts, A4 PDF invoices, A4 SVG barcode sticker sheets',
      },
    ],
    faq: [
      {
        question: 'Does StockBill keep billing when counter internet disconnects?',
        answer:
          'Yes. StockBill stores your catalog, sales, Customer Khata, and Cash Shifts in a local SQLite database on your machine so billing and receipt printing keep working offline.',
      },
      {
        question: 'Can my Desk Clerk see my purchase cost or shop profit?',
        answer:
          'No. The Desk Clerk (cashier) role can run POS billing and check retail prices/stock without accessing wholesale purchase cost, profit reports, supplier settlements, or owner settings.',
      },
      {
        question: 'What does the one-time license include?',
        answer:
          `Perpetual use of the version you purchase on the number of computers included in your plan (${formatProductSeatNumbers('stockbill')}), plus 12 months of updates. After 12 months, you can keep using that version forever or renew updates optionally.`,
      },
    ],
  },
]

export const COMPARISON_ROWS: ComparisonMetric[] = [
  {
    dimension: 'Best For',
    stockbillValue: 'Retail Shop & Counter POS',
    planningBordValue: 'Multi-Department SME / Manufacturing / Services',
  },
  {
    dimension: 'Pricing Model',
    stockbillValue: 'One-time (perpetual use, 12 mo updates)',
    planningBordValue: 'Monthly or annual subscription (annual = 10 mo)',
  },
  {
    dimension: 'Seats',
    stockbillValue: formatPlanSeatsSummary('stockbill'),
    planningBordValue: formatPlanSeatsSummary('planning-bord'),
  },
  {
    dimension: 'Accounting Depth',
    stockbillValue: 'Shop Khata, VAT & Cash Shift Z-Reports',
    planningBordValue: 'Full General Ledger, COA & Balanced Journals',
  },
  {
    dimension: 'Unique Workflows',
    stockbillValue: '80mm Thermal Receipts, Barcodes & Batch Expiry',
    planningBordValue: 'BOM Trees, Gantt Projects, CRM Kanban & HR',
  },
  {
    dimension: 'Data Storage',
    stockbillValue: 'Local SQLite + Backup & Restore',
    planningBordValue: 'Local Loopback Workspace (127.0.0.1)',
  },
  {
    dimension: 'After Trial / Expiry',
    stockbillValue: 'Read-only until activated; data exportable',
    planningBordValue: 'Read-only after expiry; data exportable',
  },
]

export const GENERAL_FAQS: ProductFaq[] = [
  {
    question: 'How does the 14-day free trial work?',
    answer: TRIAL_EXPLANATION,
  },
  {
    question: 'What happens if the internet goes down at our shop or office?',
    answer:
      'Both StockBill and The Planning Bord keep running offline for daily work. StockBill writes to a local SQLite database, and The Planning Bord uses an embedded local loopback workspace (127.0.0.1).',
  },
  {
    question: 'How do one-time licenses differ from subscriptions?',
    answer:
      `StockBill is sold one-time: you get perpetual use of your installed version on ${formatProductSeatNumbers('stockbill')} plus 12 months of updates (renewable). The Planning Bord is a monthly or annual subscription (${formatPlanSeatsSummary('planning-bord')}; annual = 10 months); if it lapses, the app enters read-only mode and your data stays exportable.`,
  },
  {
    question: 'How are Nepal (NPR) and international (USD) orders fulfilled?',
    answer:
      'International USD orders are processed by Paddle as merchant of record; your license key is delivered by email after Paddle confirms payment. Nepal NPR orders (eSewa, Khalti, Fonepay QR, or bank/ConnectIPS) are verified manually against our receiving account before a license key is issued and emailed.',
  },
  {
    question: 'How do I move a license to another computer or request a new key?',
    answer:
      'Deactivate the license from inside the app on the old computer to free its seat. If you lost your key, sign in to My Account using your email code to request a new key—your old key is revoked automatically and the new key is sent by email.',
  },
  {
    question: 'Which printers and barcode scanners work with StockBill?',
    answer:
      'StockBill supports standard 80mm thermal counter printers for receipts and Z-Reports, regular A4 printers for PDF invoices and Khata statements, A4 SVG barcode sticker sheets, and standard USB/Bluetooth barcode scanners.',
  },
]

export function getProductBySlug(slug: string): Product | undefined {
  const normalized = normalizeProductSlug(slug)
  if (!normalized) return undefined
  return PRODUCTS.find((product) => product.slug === normalized)
}

export function getProductName(slug: ProductSlug): string {
  return PRODUCTS.find((p) => p.slug === slug)?.name ?? slug
}

export function buildWhatsAppOrderUrl(message: string): string | null {
  const num = getWhatsAppNumber()
  if (!num) return null
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`
}
