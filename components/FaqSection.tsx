'use client'

import { useState } from 'react'
import { GENERAL_FAQS } from '@/lib/data'

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section className="faq-section" id="faq">
      <div className="container">
        <div className="section-tag">03 — Questions</div>
        <h2 className="section-title">Frequently asked questions</h2>
        <p className="section-subtitle">
          Clear answers about licensing, offline desktop usage, payments, and support.
        </p>

        <div className="faq-list">
          {GENERAL_FAQS.map((item, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={item.question}
                className={`faq-item${isOpen ? ' faq-item--open' : ''}`}
              >
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                >
                  <span>{item.question}</span>
                  <span className="faq-indicator" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                {isOpen && <div className="faq-answer">{item.answer}</div>}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
