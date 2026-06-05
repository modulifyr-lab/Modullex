'use client'

import { useState, useEffect, useRef } from 'react'
import type { ApiResponse, WaitlistPayload } from '@/lib/types'

type Status = 'idle' | 'loading' | 'success' | 'error'

export default function WaitlistSection() {
  const [status,        setStatus]       = useState<Status>('idle')
  const [email,         setEmail]        = useState('')
  const [inputError,    setInputError]   = useState(false)
  const [errorMsg,      setErrorMsg]     = useState('')
  const [fromProduct,   setFromProduct]  = useState<string | null>(null)
  const [highlighted,   setHighlighted]  = useState(false)
  const sectionRef = useRef<HTMLElement>(null)

  // Listen for scroll-from-notify-me events dispatched by ProductGrid
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    function handler(e: Event) {
      const detail = (e as CustomEvent<{ productCode: string }>).detail
      setFromProduct(detail?.productCode ?? null)
      setHighlighted(true)
      setTimeout(() => setHighlighted(false), 1800)
    }

    el.addEventListener('waitlist:focus', handler)
    return () => el.removeEventListener('waitlist:focus', handler)
  }, [])

  function validate(value: string): boolean {
    // More thorough than a simple includes('@') check
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
  }

  async function handleSubmit() {
    const trimmed = email.trim().toLowerCase()

    if (!trimmed || !validate(trimmed)) {
      setInputError(true)
      setErrorMsg('Enter a valid email address.')
      return
    }

    setInputError(false)
    setErrorMsg('')
    setStatus('loading')

    const payload: WaitlistPayload = { email: trimmed }
    if (fromProduct) payload.productCode = fromProduct

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data: ApiResponse = await res.json()

      if (res.status === 429) {
        setErrorMsg('Too many attempts. Try again in a minute.')
        setStatus('error')
        return
      }

      if (data.success) {
        setEmail('')          // clear the input
        setFromProduct(null)
        setStatus('success')
      } else {
        setErrorMsg(data.message || 'Something went wrong. Try again.')
        setStatus('error')
      }
    } catch {
      setErrorMsg('Network error. Check your connection and try again.')
      setStatus('error')
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEmail(e.target.value)
    if (inputError) {
      setInputError(false)
      setErrorMsg('')
    }
  }

  return (
    <section
      ref={sectionRef}
      className={`waitlist-section${highlighted ? ' waitlist-section--flash' : ''}`}
      id="waitlist"
    >
      <div className="container">
        <div className="waitlist-inner">
          <div className="wl-left">
            <div className="section-tag">03 — Waitlist</div>
            <h2 className="wl-headline">
              Be first.<br />
              <span>Not just early.</span>
            </h2>
            <p className="wl-body">
              Virtual products are released when they&apos;re ready — not on a marketing
              calendar. One email on first release. No newsletters, no drip campaigns.
            </p>
          </div>

          <div className="wl-right">
            {status === 'success' ? (
              <div className="wl-success">
                <p>
                  // Registered.<br />
                  You&apos;ll be notified when the first product ships.<br />
                  Nothing else from us until then.
                </p>
              </div>
            ) : (
              <div className="wl-form">
                {fromProduct && (
                  <p className="wl-product-context">
                    // Interested in {fromProduct}
                  </p>
                )}
                <input
                  className={`wl-input${inputError ? ' error' : ''}`}
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={handleChange}
                  onKeyDown={handleKey}
                  disabled={status === 'loading'}
                  autoComplete="email"
                  aria-label="Email address"
                  aria-invalid={inputError}
                />
                <button
                  className="wl-btn"
                  onClick={handleSubmit}
                  disabled={status === 'loading'}
                  type="button"
                >
                  {status === 'loading' ? 'Submitting...' : 'Join the Waitlist'}
                </button>
                {errorMsg && (
                  <p className="wl-error-msg" role="alert">
                    {errorMsg}
                  </p>
                )}
                <p className="wl-note">
                  // One email on launch. No account required. No marketing.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}