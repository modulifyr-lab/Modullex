import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import AccountDashboard from '@/components/AccountDashboard'

export const metadata: Metadata = {
  title: 'My Account',
  description:
    'Sign in with a 6-digit email code to check orders, view activated computers, download installers, and request a replacement key.',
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