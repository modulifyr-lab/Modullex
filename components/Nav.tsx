'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Sun, Moon, Menu, X } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { useCurrency } from '@/components/CurrencyProvider'

const NAV_LINKS = [
  { href: '/products', label: 'Products' },
  { href: '/demos', label: 'Compare' },
  { href: '/#models', label: 'Licensing' },
  { href: '/account', label: 'My Account' },
  { href: '/contact', label: 'Contact' },
]

const noopSubscribe = () => () => {}

export default function Nav() {
  const pathname = usePathname()
  const { setTheme, resolvedTheme } = useTheme()
  const { currency, setCurrency } = useCurrency()
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  )
  const [drawerOpenPath, setDrawerOpenPath] = useState<string | null>(null)
  const drawerOpen = drawerOpenPath === pathname

  function isActive(href: string) {
    if (href.startsWith('/#')) return false
    if (href === '/products') {
      return pathname === '/products' || pathname.startsWith('/products/')
    }
    return pathname === href
  }

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="nav-brand">
          <span className="nav-wordmark">Modullex</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link${isActive(item.href) ? ' nav-link--active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="nav-actions">
          <div className="currency-toggle" role="group" aria-label="Currency selector">
            <button
              type="button"
              className={`currency-btn${currency === 'NPR' ? ' currency-btn--active' : ''}`}
              onClick={() => setCurrency('NPR')}
              aria-pressed={currency === 'NPR'}
            >
              NPR
            </button>
            <button
              type="button"
              className={`currency-btn${currency === 'USD' ? ' currency-btn--active' : ''}`}
              onClick={() => setCurrency('USD')}
              aria-pressed={currency === 'USD'}
            >
              USD
            </button>
          </div>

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
            Products →
          </Link>

          <button
            type="button"
            className="nav-menu-btn"
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpenPath(drawerOpen ? null : pathname)}
          >
            {drawerOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {drawerOpen && (
        <div className="mobile-drawer">
          <nav className="mobile-drawer-links" aria-label="Mobile Navigation">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`mobile-drawer-link${isActive(item.href) ? ' mobile-drawer-link--active' : ''}`}
              >
                <span>{item.label}</span>
                <span>→</span>
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}
