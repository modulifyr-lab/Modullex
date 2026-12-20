import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { Syne, DM_Sans, JetBrains_Mono } from 'next/font/google'
import { ThemeProvider } from '@/components/ThemeProvider'
import { CurrencyProvider } from '@/components/CurrencyProvider'
import { BASE_URL } from '@/lib/data'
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
  weight: ['400', '500', '600'],
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Modullex — Software Off the Shelf by Modulifyr',
    template: '%s | Modullex',
  },
  description:
    'Desktop software by Modulifyr — StockBill (one-time retail POS & Khata) and The Planning Bord (desktop ERP subscription). 14-day free trial included.',
  metadataBase: new URL(BASE_URL),
  openGraph: {
    title: 'Modullex — Software Off the Shelf by Modulifyr',
    description:
      'Desktop software with a 14-day free trial. StockBill (one-time) and The Planning Bord (subscription).',
    siteName: 'Modullex',
    url: BASE_URL,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Modullex — Software Off the Shelf by Modulifyr',
    description:
      'Desktop software with a 14-day free trial. StockBill (one-time) and The Planning Bord (subscription).',
  },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const nonce = (await headers()).get('x-nonce') ?? undefined

  return (
    <html
      lang="en"
      className={`${syne.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
          nonce={nonce}
        >
          <CurrencyProvider>{children}</CurrencyProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}