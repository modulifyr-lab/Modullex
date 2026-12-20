import type { Metadata } from 'next'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import AdminOrdersClient from '@/components/AdminOrdersClient'

export const metadata: Metadata = {
  title: 'Orders Admin',
  robots: { index: false, follow: false },
}

export default function AdminOrdersPage() {
  return (
    <>
      <Nav />
      <main>
        <AdminOrdersClient />
      </main>
      <Footer />
    </>
  )
}
