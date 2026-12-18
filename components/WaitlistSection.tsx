'use client'

import { useState, useEffect, useRef } from 'react'
import type { ApiResponse, WaitlistPayload } from '@/lib/types'
import { PRODUCTS } from '@/lib/data'

type Status = 'idle' | 'loading' | 'success' | 'error'

export default function WaitlistSection() {
  const [status, setStatus] = useState<Status>('idle')
  const [email, setEmail] = useState('')
  const [selectedProduct, setSelectedProduct] = useState('')
  const [inputError, setInputError] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [highlighted, setHighlighted] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    function handler(e: Event) {
      const detail = (e as CustomEvent<{ productCode: string }>).detail
      if (detail?.productCode) {
        setSelectedProduct(detail.productCode)
      }
      setHighlighted(true)
      setTimeout(() => setHighlighted(false), 1800)
    }

    el.addEventListener('waitlist:focus', handler)
    return () => el.removeEventListener('waitlist:focus', handler)
  }, [])

  function validate(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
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
    if (selectedProduct) payload.productCode = selectedProduct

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
        setEmail('')
        setSelectedProduct('')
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

  return (
    <section
      ref={sectionRef}
      className={`waitlist-section${highlighted ? ' waitlist-section--flash' : ''}`}
      id="waitlist"
    >
      <div className="container">
        <div className="waitlist-card">
          <div>
            <div className="section-tag">04 — Release Alerts</div>
            <h2 className="wl-headline">
              Be first.<br />
              <span>Not just early.</span>
            </h2>
            <p className="wl-body">
              Modullex ships new software and major version milestones when engineering
              quality is locked—not on a marketing calendar. Receive one clean notice
              when your selected release goes live.
            </p>
          </div>

          <div>
            {status === 'success' ? (
              <div className="wl-success">
                <p>
                  // Registered.<br />
                  You&apos;ll receive a single notification when the selected release
                  ships. No spam, no drip campaigns.
                </p>
              </div>
            ) : (
              <form className="wl-form" onSubmit={handleSubmit} noValidate>
                <label className="wl-label" htmlFor="wl-product-select">
                  Product Interest (Optional)
                </label>
                <select
                  id="wl-product-select"
                  className="wl-select"
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  disabled={status === 'loading'}
                >
                  <option value="">All Modullex Releases</option>
                  {PRODUCTS.map((p) => (
                    <option key={p.id} value={p.codename}>
                      {p.name} ({p.codename})
                    </option>
                  ))}
                </select>

                <label className="wl-label" htmlFor="wl-email-input">
                  Email Address
                </label>
                <input
                  id="wl-email-input"
                  className={`wl-input${inputError ? ' error' : ''}`}
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (inputError) {
                      setInputError(false)
                      setErrorMsg('')
                    }
                  }}
                  disabled={status === 'loading'}
                  autoComplete="email"
                  aria-invalid={inputError}
                />

                <button
                  className="btn-primary btn-block"
                  disabled={status === 'loading'}
                  type="submit"
                >
                  {status === 'loading' ? 'Submitting...' : 'Notify Me on Release →'}
                </button>

                {errorMsg && (
                  <p className="wl-error-msg" role="alert">
                    {errorMsg}
                  </p>
                )}

                <p className="wl-note">
                  // Release alerts only. No account required. Unsubscribe anytime.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}