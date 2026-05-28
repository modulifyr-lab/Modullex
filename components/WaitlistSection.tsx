'use client'

import { useState, useRef } from 'react'
import type { ApiResponse } from '@/lib/types'

type Status = 'idle' | 'loading' | 'success' | 'error'

export default function WaitlistSection() {
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleSubmit() {
    const email = inputRef.current?.value?.trim() ?? ''

    if (!email || !email.includes('@') || !email.includes('.')) {
      setErrorMsg('Enter a valid email address.')
      inputRef.current?.classList.add('error')
      return
    }

    inputRef.current?.classList.remove('error')
    setErrorMsg('')
    setStatus('loading')

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data: ApiResponse = await res.json()

      if (data.success) {
        setStatus('success')
      } else {
        setErrorMsg(data.message || 'Something went wrong. Try again.')
        setStatus('error')
      }
    } catch {
      setErrorMsg('Network error. Try again.')
      setStatus('error')
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleSubmit()
  }

  return (
    <section className="waitlist-section">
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
            <input
              ref={inputRef}
              className="wl-input"
              type="email"
              placeholder="your@email.com"
              onKeyDown={handleKey}
              disabled={status === 'loading'}
            />
            <button
              className="wl-btn"
              onClick={handleSubmit}
              disabled={status === 'loading'}
            >
              {status === 'loading' ? 'Submitting...' : 'Join the Waitlist'}
            </button>
            {errorMsg && <p className="wl-error-msg">{errorMsg}</p>}
            <p className="wl-note">
              // One email on launch. No account required. No marketing.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
