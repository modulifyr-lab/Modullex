import type { Metadata, Viewport } from 'next'
import { Syne, DM_Sans, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-syne',
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['300', '400', '500'],
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
  display: 'swap',
})

// metadataBase is the canonical origin — all relative OG/twitter URLs resolve against it.
// Do NOT also set openGraph.url; that creates a conflict in Next.js 15's metadata boundary.
export const metadata: Metadata = {
  title: 'Modulifyr · Virtual — Software, Off the Shelf',
  description:
    'Modulifyr Virtual is the consumer software arm of Modulifyr. Opinionated software products built internally and sold directly to end users.',
  metadataBase: new URL('https://virtual.modulifyr.com'),
  openGraph: {
    title: 'Modulifyr · Virtual',
    description: 'Software, off the shelf.',
    siteName: 'Modulifyr Virtual',
    type: 'website',
    // ← no `url` field here; Next.js derives it from metadataBase automatically
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Modulifyr · Virtual',
    description: 'Software, off the shelf.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

// viewport must be a separate named export in Next.js 15 — never inside metadata.
// themeColor is intentionally omitted: it triggers a layout-router reconciliation
// bug in 15.4–15.5.x when combined with App Router client-side navigation.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body>{children}</body>
    </html>
  )
}