import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import AccountDashboard from '@/components/AccountDashboard'

export const metadata: Metadata = {
  title: 'My Account — Modulifyr Virtual',
  description: 'View your purchases, license keys, and downloads.',
  robots: { index: false, follow: false },
}

export default function AccountPage() {
  return (
    <>
      <Nav />
      <main style={{ paddingTop: '73px' }}>
        <AccountDashboard />
      </main>
      <Footer />
    </>
  )
}