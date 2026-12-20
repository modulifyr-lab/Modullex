'use client'

import { useState } from 'react'
import type { ApiResponse, ContactTopic } from '@/lib/types'

type Status = 'idle' | 'loading' | 'success' | 'error'

const PRODUCT_OPTIONS = ['StockBill', 'The Planning Bord', 'Both'] as const
const REQUEST_TYPES: Extract<
  ContactTopic,
  'Trial Installer' | 'Live Walkthrough' | 'Licensing'
>[] = ['Trial Installer', 'Live Walkthrough', 'Licensing']

export default function WaitlistSection() {
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [product, setProduct] = useState<(typeof PRODUCT_OPTIONS)[number]>('StockBill')
  const [requestType, setRequestType] =
    useState<(typeof REQUEST_TYPES)[number]>('Trial Installer')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [feedback, setFeedback] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFeedback('')

    const trimmedName = name.trim()
    const trimmedContact = contact.trim()
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedContact)
    const isPhone = trimmedContact.replace(/\D/g, '').length >= 7

    if (trimmedName.length < 2) {
      setFeedback('Please enter your name.')
      setStatus('error')
      return
    }

    if (!isEmail && !isPhone) {
      setFeedback('Enter a valid email address or phone number.')
      setStatus('error')
      return
    }

    setStatus('loading')

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: isEmail ? trimmedContact.toLowerCase() : '',
          phone: isPhone ? trimmedContact : '',
          product,
          topic: requestType,
          message:
            message.trim() || `${requestType} question regarding ${product} from homepage.`,
        }),
      })

      const data: ApiResponse = await res.json()
      if (!res.ok || !data.success) {
        setFeedback(data.message || 'Unable to submit request. Try again.')
        setStatus('error')
        return
      }

      setName('')
      setContact('')
      setMessage('')
      setFeedback(data.message)
      setStatus('success')
    } catch {
      setFeedback('Network error. Check your connection and try again.')
      setStatus('error')
    }
  }

  return (
    <section className="waitlist-section" id="contact-order">
      <div className="container">
        <div className="waitlist-card">
          <div>
            <div className="section-tag">04 — Questions</div>
            <h2 className="wl-headline">
              Need help choosing <span>the right fit?</span>
            </h2>
            <p className="wl-body">
              Send a quick note about your shop or team workflow. For purchases, use the
              Buy button on any product page so your order is tracked properly in our
              fulfilment system.
            </p>
          </div>

          <div>
            {status === 'success' ? (
              <div className="wl-success">
                <p>{feedback}</p>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  style={{ marginTop: '14px' }}
                  onClick={() => {
                    setStatus('idle')
                    setFeedback('')
                  }}
                >
                  Send Another Question
                </button>
              </div>
            ) : (
              <form className="wl-form" onSubmit={handleSubmit} noValidate>
                <div className="contact-row">
                  <div className="account-field">
                    <label className="wl-label" htmlFor="direct-name">
                      Name *
                    </label>
                    <input
                      id="direct-name"
                      className="wl-input"
                      type="text"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={status === 'loading'}
                    />
                  </div>

                  <div className="account-field">
                    <label className="wl-label" htmlFor="direct-contact">
                      Email or Phone *
                    </label>
                    <input
                      id="direct-contact"
                      className="wl-input"
                      type="text"
                      placeholder="you@shop.com or phone"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      disabled={status === 'loading'}
                    />
                  </div>
                </div>

                <div className="contact-row">
                  <div className="account-field">
                    <label className="wl-label" htmlFor="direct-product">
                      Product
                    </label>
                    <select
                      id="direct-product"
                      className="wl-select"
                      value={product}
                      onChange={(e) =>
                        setProduct(e.target.value as (typeof PRODUCT_OPTIONS)[number])
                      }
                      disabled={status === 'loading'}
                    >
                      {PRODUCT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="account-field">
                    <label className="wl-label" htmlFor="direct-type">
                      Topic
                    </label>
                    <select
                      id="direct-type"
                      className="wl-select"
                      value={requestType}
                      onChange={(e) =>
                        setRequestType(e.target.value as (typeof REQUEST_TYPES)[number])
                      }
                      disabled={status === 'loading'}
                    >
                      {REQUEST_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="account-field">
                  <label className="wl-label" htmlFor="direct-msg">
                    Message (Optional)
                  </label>
                  <textarea
                    id="direct-msg"
                    className="wl-textarea"
                    rows={3}
                    placeholder="Operating system, number of computers, or question..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={status === 'loading'}
                  />
                </div>

                <button
                  className="btn-primary btn-block"
                  disabled={status === 'loading'}
                  type="submit"
                >
                  {status === 'loading' ? 'Sending...' : 'Send Question →'}
                </button>

                {status === 'error' && feedback && (
                  <p className="wl-error-msg" role="alert">
                    {feedback}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}