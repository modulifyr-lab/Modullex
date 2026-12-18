'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Sun, Moon, Menu, X, ArrowUpRight } from 'lucide-react'
import { useState, useEffect } from 'react'

const NAV_LINKS = [
  { href: '/products', label: 'Products' },
  { href: '/demos', label: 'Demos' },
  { href: '/#models', label: 'Pricing' },
  { href: 'https://modulifyr.com', label: 'Modulifyr', external: true },
  { href: '/contact', label: 'Contact' },
]

export default function Nav() {
  const pathname = usePathname()
  const { setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  function isActive(href: string) {
    if (href.startsWith('http') || href.startsWith('/#')) return false
    if (href === '/products') return pathname === '/products' || pathname.startsWith('/products/')
    return pathname === href
  }

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="nav-brand">
          <span className="nav-wordmark">Modullex</span>
          <span className="nav-badge">by Modulifyr</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) =>
            item.external ? (
              <a
                key={item.href}
                href={item.href}
                className="nav-link"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                {item.label}
                <ArrowUpRight size={12} aria-hidden="true" />
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link${isActive(item.href) ? ' nav-link--active' : ''}`}
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="nav-actions">
          <Link
            href="/account"
            className={`nav-portal-link${pathname === '/account' ? ' nav-portal-link--active' : ''}`}
          >
            Portal
          </Link>

          <button
            type="button"
            className="theme-toggle"
            aria-label="Toggle light or dark theme"
            onClick={() => setTheme(resolvedTheme === 'light' ? 'dark' : 'light')}
          >
            {mounted ? (
              resolvedTheme === 'light' ? <Moon size={16} /> : <Sun size={16} />
            ) : (
              <Sun size={16} />
            )}
          </button>

          <Link href="/products" className="nav-cta">
            Browse Store →
          </Link>

          <button
            type="button"
            className="nav-menu-btn"
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((prev) => !prev)}
          >
            {drawerOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {drawerOpen && (
        <div className="mobile-drawer">
          <nav className="mobile-drawer-links" aria-label="Mobile Navigation">
            {NAV_LINKS.map((item) =>
              item.external ? (
                <a
                  key={item.href}
                  href={item.href}
                  className="mobile-drawer-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`mobile-drawer-link${isActive(item.href) ? ' mobile-drawer-link--active' : ''}`}
                >
                  <span>{item.label}</span>
                  <span>→</span>
                </Link>
              )
            )}
            <Link
              href="/account"
              className={`mobile-drawer-link${pathname === '/account' ? ' mobile-drawer-link--active' : ''}`}
            >
              <span>License Portal</span>
              <span>→</span>
            </Link>
            <Link href="/products" className="btn-primary btn-block" style={{ marginTop: '6px' }}>
              Browse Store →
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
