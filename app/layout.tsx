import type { Metadata, Viewport } from 'next'
import { Syne, DM_Sans, JetBrains_Mono } from 'next/font/google'
import PaddleProvider from '@/components/PaddleProvider'
import { ThemeProvider } from '@/components/ThemeProvider'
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
    'Modullex is the commercial software division of Modulifyr. Ready-to-deploy tools built in-house with transparent licensing, direct ownership, and zero agency timelines.',
  metadataBase: new URL(BASE_URL),
  openGraph: {
    title: 'Modullex — Software Off the Shelf by Modulifyr',
    description:
      'Ready-to-deploy tools built in-house—transparent licensing, direct ownership, zero agency timelines.',
    siteName: 'Modullex',
    url: BASE_URL,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Modullex — Software Off the Shelf by Modulifyr',
    description:
      'Ready-to-deploy tools built in-house—transparent licensing, direct ownership, zero agency timelines.',
  },
  robots: { index: true, follow: true },
}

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
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <PaddleProvider />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}