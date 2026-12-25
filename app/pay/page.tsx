import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import PayCheckoutClient from '@/components/PayCheckoutClient'
import {
  getLegalConfig,
  getPaddleClientToken,
  getPaddleEnvironment,
} from '@/lib/config'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Complete your payment',
  robots: { index: false, follow: false },
}

export default async function PayPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const nonce = (await headers()).get('x-nonce') ?? undefined
  const params = await searchParams
  const rawTxn = params._ptxn
  const candidate = Array.isArray(rawTxn) ? rawTxn[0] : rawTxn
  const trimmed = typeof candidate === 'string' ? candidate.trim() : ''
  const transactionId = /^txn_[a-zA-Z0-9_-]+$/.test(trimmed) ? trimmed : ''

  const clientToken = getPaddleClientToken()
  const paddleEnv = getPaddleEnvironment()
  const supportEmail = getLegalConfig().supportEmail

  return (
    <>
      <Nav />
      <main>
        <PayCheckoutClient
          transactionId={transactionId}
          clientToken={clientToken}
          paddleEnv={paddleEnv}
          supportEmail={supportEmail}
          nonce={nonce}
        />
      </main>
      <Footer />
    </>
  )
}
