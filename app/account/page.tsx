import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import AccountDashboard from '@/components/AccountDashboard'

export const metadata: Metadata = {
  title: 'License Portal',
  description: 'Retrieve your Modullex software purchases, license keys, and installer details.',
  robots: { index: false, follow: false },
}

export default function AccountPage() {
  return (
    <>
      <Nav />
      <main>
        <AccountDashboard />
      </main>
      <Footer />
    </>
  )
}