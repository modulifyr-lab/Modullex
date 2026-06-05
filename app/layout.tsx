import type { Metadata, Viewport } from 'next'
import { Syne, DM_Sans, JetBrains_Mono } from 'next/font/google'
import PaddleProvider from '@/components/PaddleProvider'
import { ThemeProvider } from '@/components/ThemeProvider'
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
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Modulifyr · Virtual',
    description: 'Software, off the shelf.',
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
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <PaddleProvider />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}