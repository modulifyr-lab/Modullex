'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { AlertCircle, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react'

interface PaddleEventPayload {
  name?: string
}

interface PaddleV2Global {
  Environment?: {
    set?: (env: 'sandbox' | 'production') => void
  }
  Initialize?: (options: {
    token: string
    eventCallback?: (event: PaddleEventPayload) => void
  }) => void
  Checkout?: {
    open?: (options: { transactionId: string }) => void
  }
}

function getWindowPaddle(): PaddleV2Global | undefined {
  if (typeof window === 'undefined') return undefined
  return (window as unknown as { Paddle?: PaddleV2Global }).Paddle
}

export interface PayCheckoutClientProps {
  transactionId: string
  clientToken: string
  paddleEnv: 'sandbox' | 'production'
  supportEmail: string
  nonce?: string
}

type PayViewState = 'loading' | 'ready' | 'completed' | 'closed' | 'error'

function SupportLink({ supportEmail, label = 'Contact support' }: { supportEmail: string; label?: string }) {
  if (supportEmail) {
    return (
      <a href={`mailto:${supportEmail}`} className="payment-terms-link">
        {label}
      </a>
    )
  }
  return (
    <Link href="/contact" className="payment-terms-link">
      {label}
    </Link>
  )
}

export default function PayCheckoutClient({
  transactionId,
  clientToken,
  paddleEnv,
  supportEmail,
  nonce,
}: PayCheckoutClientProps) {
  const [status, setStatus] = useState<PayViewState>('loading')
  const initializedRef = useRef(false)
  const completedRef = useRef(false)
  const warnedMissingTokenRef = useRef(false)

  useEffect(() => {
    if (!clientToken && !warnedMissingTokenRef.current) {
      warnedMissingTokenRef.current = true
      console.warn('Paddle checkout unavailable: missing NEXT_PUBLIC_PADDLE_CLIENT_TOKEN')
    }
  }, [clientToken])

  const initPaddle = useCallback(() => {
    if (initializedRef.current) return
    if (!clientToken || !transactionId) return
    const paddle = getWindowPaddle()
    if (!paddle || !paddle.Initialize) return

    try {
      initializedRef.current = true
      if (paddleEnv === 'sandbox' && paddle.Environment?.set) {
        paddle.Environment.set('sandbox')
      }
      paddle.Initialize({
        token: clientToken,
        eventCallback: (event: PaddleEventPayload) => {
          const eventName = event?.name
          if (eventName === 'checkout.completed') {
            completedRef.current = true
            setStatus('completed')
          } else if (eventName === 'checkout.closed') {
            if (!completedRef.current) {
              setStatus('closed')
            }
          } else if (eventName === 'checkout.error') {
            setStatus('error')
          } else if (eventName === 'checkout.loaded') {
            setStatus('ready')
          }
        },
      })
      setStatus('ready')
    } catch {
      initializedRef.current = false
      setStatus('error')
    }
  }, [clientToken, transactionId, paddleEnv])

  useEffect(() => {
    if (!clientToken || !transactionId || !getWindowPaddle()?.Initialize) {
      return
    }
    let cancelled = false
    queueMicrotask(() => {
      if (!cancelled) {
        initPaddle()
      }
    })
    return () => {
      cancelled = true
    }
  }, [clientToken, transactionId, initPaddle])

  function handleReopen() {
    if (!transactionId) return
    const open = getWindowPaddle()?.Checkout?.open
    if (!open) {
      setStatus('error')
      return
    }
    try {
      setStatus('ready')
      open({ transactionId })
    } catch {
      setStatus('error')
    }
  }

  let body: React.ReactNode

  if (!clientToken) {
    body = (
      <>
        <div className="pay-icon pay-icon--neutral" aria-hidden="true">
          <CreditCard size={22} />
        </div>
        <div className="section-tag">Checkout</div>
        <h1 className="pay-title">Checkout is not open yet</h1>
        <p className="pay-copy">
          Online card payments are not switched on yet. You can still download the 14-day
          free trial on any product page or reach out if you need help ordering.
        </p>
        <div className="pay-actions">
          <Link href="/products" className="btn-primary btn-block">
            Browse products
          </Link>
          <SupportLink
            supportEmail={supportEmail}
            label={supportEmail ? supportEmail : 'Contact support'}
          />
        </div>
      </>
    )
  } else if (!transactionId) {
    body = (
      <>
        <div className="pay-icon pay-icon--neutral" aria-hidden="true">
          <AlertCircle size={22} />
        </div>
        <div className="section-tag">Checkout</div>
        <h1 className="pay-title">No payment found for this link</h1>
        <p className="pay-copy">
          This payment link is missing a valid transaction reference. Start a new order
          from a product page or contact support if you followed an invoice link.
        </p>
        <div className="pay-actions">
          <Link href="/products" className="btn-primary btn-block">
            Browse products
          </Link>
          <SupportLink supportEmail={supportEmail} label="Contact support" />
        </div>
      </>
    )
  } else if (status === 'completed') {
    body = (
      <>
        <div className="pay-icon pay-icon--success" aria-hidden="true">
          <CheckCircle2 size={22} />
        </div>
        <div className="section-tag">Payment received</div>
        <h1 className="pay-title">Payment received</h1>
        <p className="pay-copy">
          Payment received. Your licence is issued after we confirm the order; you will
          get an email.
        </p>
        <div className="pay-actions">
          <Link href="/account" className="btn-primary btn-block">
            Go to My Account
          </Link>
          <SupportLink supportEmail={supportEmail} label="Need help? Contact support" />
        </div>
      </>
    )
  } else if (status === 'closed') {
    body = (
      <>
        <div className="pay-icon pay-icon--neutral" aria-hidden="true">
          <CreditCard size={22} />
        </div>
        <div className="section-tag">Checkout</div>
        <h1 className="pay-title">Checkout closed</h1>
        <p className="pay-copy">
          No charge has been completed yet. You can reopen the secure Paddle checkout
          window whenever you are ready.
        </p>
        <div className="pay-actions">
          <button type="button" className="btn-primary btn-block" onClick={handleReopen}>
            Reopen checkout
          </button>
          <Link href="/products" className="payment-terms-link">
            Return to products
          </Link>
        </div>
      </>
    )
  } else if (status === 'error') {
    body = (
      <>
        <div className="pay-icon pay-icon--error" aria-hidden="true">
          <AlertCircle size={22} />
        </div>
        <div className="section-tag">Checkout</div>
        <h1 className="pay-title">Something went wrong</h1>
        <p className="pay-copy">
          We could not open or complete the checkout window right now. Please try again
          or contact support for assistance.
        </p>
        <div className="pay-actions">
          <button type="button" className="btn-primary btn-block" onClick={handleReopen}>
            Try again
          </button>
          <SupportLink supportEmail={supportEmail} label="Contact support" />
        </div>
      </>
    )
  } else {
    body = (
      <>
        <div className="pay-icon pay-icon--neutral" aria-hidden="true">
          <CreditCard size={22} />
        </div>
        <div className="section-tag">Secure checkout</div>
        <h1 className="pay-title">Complete your payment</h1>
        <p className="pay-copy">
          {status === 'loading'
            ? 'Loading the secure Paddle checkout window...'
            : 'Complete your payment in the secure Paddle checkout overlay.'}
        </p>
        <div className="pay-actions">
          <button
            type="button"
            className="btn-primary btn-block"
            onClick={handleReopen}
            disabled={status === 'loading'}
          >
            {status === 'loading' ? 'Loading checkout...' : 'Open checkout'}
          </button>
          <Link href="/products" className="payment-terms-link">
            Cancel and return to products
          </Link>
        </div>
      </>
    )
  }

  return (
    <section className="pay-page">
      {clientToken && transactionId && (
        <Script
          src="https://cdn.paddle.com/paddle/v2/paddle.js"
          strategy="afterInteractive"
          nonce={nonce}
          onLoad={initPaddle}
          onError={() => setStatus('error')}
        />
      )}
      <div className="container">
        <div className="pay-card">
          {body}

          <div className="pay-trust">
            <div className="pay-trust-row">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Payments are handled by Paddle, our merchant of record.</span>
            </div>
            <div className="pay-trust-links">
              <Link href="/terms" className="pay-trust-link">
                Terms
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/privacy" className="pay-trust-link">
                Privacy
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/terms#refunds" className="pay-trust-link">
                Refund policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
