'use client'

import { useState } from 'react'
import type { ApiResponse, ContactPayload } from '@/lib/types'

type Status = 'idle' | 'loading' | 'success' | 'error'

const TOPICS: ContactPayload['topic'][] = [
  'Licensing',
  'Support',
  'Custom Setup',
]

export default function ContactForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [topic, setTopic] = useState<ContactPayload['topic']>('Licensing')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [feedback, setFeedback] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFeedback('')

    if (name.trim().length < 2) {
      setFeedback('Please enter your name.')
      setStatus('error')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setFeedback('Please enter a valid email address.')
      setStatus('error')
      return
    }
    if (message.trim().length < 10) {
      setFeedback('Please include at least 10 characters in your message.')
      setStatus('error')
      return
    }

    setStatus('loading')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          topic,
          message: message.trim(),
        }),
      })
      const data: ApiResponse = await res.json()

      if (!res.ok || !data.success) {
        setFeedback(data.message || 'Could not send your message.')
        setStatus('error')
        return
      }

      setName('')
      setEmail('')
      setMessage('')
      setFeedback(data.message)
      setStatus('success')
    } catch {
      setFeedback('Network error. Check your connection and try again.')
      setStatus('error')
    }
  }

  return (
    <div className="contact-card">
      {status === 'success' ? (
        <div className="wl-success">
          <p>{feedback}</p>
          <button
            type="button"
            className="btn-ghost btn-sm"
            style={{ marginTop: '16px' }}
            onClick={() => {
              setStatus('idle')
              setFeedback('')
            }}
          >
            Send Another Inquiry
          </button>
        </div>
      ) : (
        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className="contact-row">
            <div className="account-field">
              <label className="account-label" htmlFor="contact-name">
                Full Name
              </label>
              <input
                id="contact-name"
                type="text"
                className="wl-input"
                placeholder="Rijan Mainali"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={status === 'loading'}
              />
            </div>

            <div className="account-field">
              <label className="account-label" htmlFor="contact-email">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                className="wl-input"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={status === 'loading'}
              />
            </div>
          </div>

          <div className="account-field">
            <label className="account-label" htmlFor="contact-topic">
              Topic
            </label>
            <select
              id="contact-topic"
              className="wl-select"
              value={topic}
              onChange={(e) => setTopic(e.target.value as ContactPayload['topic'])}
              disabled={status === 'loading'}
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="account-field">
            <label className="account-label" htmlFor="contact-message">
              Message
            </label>
            <textarea
              id="contact-message"
              className="wl-textarea"
              rows={5}
              placeholder="Tell us which Modullex product, licensing tier, or custom setup you need help with..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={status === 'loading'}
            />
          </div>

          {status === 'error' && feedback && (
            <p className="wl-error-msg" role="alert">
              {feedback}
            </p>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={status === 'loading'}
          >
            {status === 'loading' ? 'Sending...' : 'Send Message →'}
          </button>
        </form>
      )}
    </div>
  )
}
