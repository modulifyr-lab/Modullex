'use client'

import Link from 'next/link'
import { useTheme } from 'next-themes'
import { Sun, Moon } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function Nav() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <nav className="nav">
      <div className="nav-inner">
        <div className="nav-left">
          <Link href="/" className="nav-brand">
            <span className="nav-parent">Modulifyr</span>
            <span className="nav-dot">·</span>
            <span className="nav-sub">Virtual</span>
          </Link>
        </div>

        <div className="nav-links">
          <Link href="/products" className="nav-link">Products</Link>
          <Link href="/account" className="nav-link">Account</Link>
          <a
            href="https://modulifyr.com"
            className="nav-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            Modulifyr
          </a>
          <a href="mailto:hello@modulifyr.com" className="nav-link">
            Contact
          </a>
        </div>

        <div className="flex items-center gap-3">
          {mounted && (
            <button
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="p-2 rounded-full transition-colors"
              aria-label="Toggle theme"
              style={{ color: "var(--mid)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--white)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--mid)")}
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>
          )}
          <div className="nav-pill">Pre-Launch</div>
        </div>
      </div>
    </nav>
  )
}
