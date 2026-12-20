'use client'

import {
  createContext,
  useContext,
  useSyncExternalStore,
  useCallback,
  type ReactNode,
} from 'react'
import { formatMoney, type Currency } from '@/lib/pricing'
import type { CurrencyCode } from '@/lib/types'

interface CurrencyContextValue {
  currency: CurrencyCode
  setCurrency: (next: CurrencyCode) => void
  formatAmount: (nprAmount: number, usdAmount: number) => string
}

const STORAGE_KEY = 'modullex-currency'
const listeners = new Set<() => void>()

function emitChange() {
  for (const listener of listeners) listener()
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot(): CurrencyCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'NPR' || saved === 'USD') return saved
  } catch {
    // Ignore storage errors
  }
  return 'NPR'
}

function getServerSnapshot(): CurrencyCode {
  return 'NPR'
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: 'NPR',
  setCurrency: () => {},
  formatAmount: (nprAmount) => formatMoney(nprAmount, 'NPR'),
})

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const currency = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setCurrency = useCallback((next: CurrencyCode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore storage errors
    }
    emitChange()
  }, [])

  const formatAmount = useCallback(
    (nprAmount: number, usdAmount: number) =>
      formatMoney(currency === 'NPR' ? nprAmount : usdAmount, currency as Currency),
    [currency]
  )

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatAmount }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency() {
  return useContext(CurrencyContext)
}
