'use client'

import { useState } from 'react'
import type { PreviewVariant } from '@/lib/types'

interface ProductPreviewProps {
  src?: string
  alt: string
  variant: PreviewVariant
  codename?: string
  title?: string
  accentColor?: string
  interactive?: boolean
}

function InteractiveTerminalMock({
  codename = 'MLX-02',
  interactive = false,
}: {
  codename?: string
  interactive?: boolean
}) {
  const endpoints = [
    {
      method: 'POST',
      color: '#f5b52e',
      path: '/api/checkout',
      status: '200 OK · 11ms',
      json: '{\n  "licenseKey": "MLX2-TRP4-190F",\n  "activations": 3,\n  "verified": true\n}',
      diffOld: '"status": "pending"',
      diffNew: '"status": "active"',
    },
    {
      method: 'GET',
      color: '#2fb8c8',
      path: '/api/orders/latest',
      status: '200 OK · 8ms',
      json: '{\n  "orderId": "MLX-2026-9104",\n  "currency": "NPR",\n  "rail": "esewa"\n}',
      diffOld: '"rail": "manual"',
      diffNew: '"rail": "esewa"',
    },
    {
      method: 'WS',
      color: '#ef4444',
      path: '/stream/webhooks',
      status: 'LIVE · 1.2ms',
      json: '{\n  "event": "transaction.completed",\n  "hmacValid": true,\n  "replay": "ready"\n}',
      diffOld: '"hmacValid": false',
      diffNew: '"hmacValid": true',
    },
  ]

  const [activeIdx, setActiveIdx] = useState(0)
  const [tab, setTab] = useState<'body' | 'diff'>('body')
  const current = endpoints[activeIdx]

  return (
    <div className="ui-mock ui-mock--terminal">
      <div className="ui-mock-sidebar">
        <div className="ui-mock-label">{codename} · SUITES</div>
        {endpoints.map((ep, idx) => (
          <button
            key={ep.path}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setActiveIdx(idx)}
            className={`ui-mock-nav-item${activeIdx === idx ? ' ui-mock-nav-item--active' : ''}`}
          >
            <span className="ui-mock-method" style={{ color: ep.color }}>
              {ep.method}
            </span>
            <span className="ui-mock-path">{ep.path}</span>
          </button>
        ))}
      </div>

      <div className="ui-mock-main">
        <div className="ui-mock-urlbar">
          <span className="ui-mock-pill" style={{ color: current.color }}>
            {current.method}
          </span>
          <span className="ui-mock-urltext">https://api.modulifyr.com{current.path}</span>
          <span className="ui-mock-status">{current.status}</span>
        </div>

        <div className="ui-mock-subtabs">
          <button
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setTab('body')}
            className={`ui-mock-subtab${tab === 'body' ? ' ui-mock-subtab--active' : ''}`}
          >
            JSON Body
          </button>
          <button
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setTab('diff')}
            className={`ui-mock-subtab${tab === 'diff' ? ' ui-mock-subtab--active' : ''}`}
          >
            Schema Diff
          </button>
        </div>

        {tab === 'body' ? (
          <pre className="ui-mock-code">{current.json}</pre>
        ) : (
          <div className="ui-mock-diff">
            <div className="ui-mock-diff-del">- {current.diffOld}</div>
            <div className="ui-mock-diff-add">+ {current.diffNew}</div>
          </div>
        )}
      </div>
    </div>
  )
}

function InteractiveAnalyticsMock({
  interactive = false,
}: {
  interactive?: boolean
}) {
  const [calendar, setCalendar] = useState<'BS' | 'AD'>('BS')
  const [selectedDay, setSelectedDay] = useState(4)

  const bars = [42, 68, 55, 84, 96, 72, 88]
  const invoices =
    calendar === 'BS'
      ? [
          { id: 'INV-2083-41', party: 'Sagarmatha Traders', amt: 'NPR 14,200' },
          { id: 'INV-2083-42', party: 'Birat Hardware', amt: 'NPR 8,650' },
          { id: 'INV-2083-43', party: 'Jhapa Electronics', amt: 'NPR 22,400' },
        ]
      : [
          { id: 'INV-2026-41', party: 'Sagarmatha Traders', amt: '$106.00' },
          { id: 'INV-2026-42', party: 'Birat Hardware', amt: '$64.50' },
          { id: 'INV-2026-43', party: 'Jhapa Electronics', amt: '$167.00' },
        ]

  return (
    <div className="ui-mock ui-mock--analytics">
      <div className="ui-mock-topbar">
        <span className="ui-mock-label">KOSHI LEDGER · OFFLINE VAULT</span>
        <div className="ui-mock-switch">
          <button
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setCalendar('BS')}
            className={`ui-mock-subtab${calendar === 'BS' ? ' ui-mock-subtab--active' : ''}`}
          >
            BS 2083
          </button>
          <button
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setCalendar('AD')}
            className={`ui-mock-subtab${calendar === 'AD' ? ' ui-mock-subtab--active' : ''}`}
          >
            AD 2026
          </button>
        </div>
      </div>

      <div className="ui-mock-kpis">
        <div className="ui-mock-kpi">
          <div className="ui-mock-kpi-lbl">Daily Sales</div>
          <div className="ui-mock-kpi-val" style={{ color: 'var(--accent-amber)' }}>
            {calendar === 'BS' ? 'NPR 45,250' : '$337.50'}
          </div>
        </div>
        <div className="ui-mock-kpi">
          <div className="ui-mock-kpi-lbl">VAT Collected</div>
          <div className="ui-mock-kpi-val" style={{ color: 'var(--accent-cyan)' }}>
            {calendar === 'BS' ? 'NPR 5,882' : '$43.88'}
          </div>
        </div>
        <div className="ui-mock-kpi">
          <div className="ui-mock-kpi-lbl">Sync Status</div>
          <div className="ui-mock-kpi-val" style={{ color: 'var(--accent-emerald)' }}>
            Local Ready
          </div>
        </div>
      </div>

      <div className="ui-mock-split">
        <div className="ui-mock-chart">
          {bars.map((height, idx) => (
            <button
              key={idx}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && setSelectedDay(idx)}
              className={`ui-mock-bar${selectedDay === idx ? ' ui-mock-bar--active' : ''}`}
              style={{ height: `${height}%` }}
              aria-label={`Day ${idx + 1} volume`}
            />
          ))}
        </div>

        <div className="ui-mock-list">
          {invoices.map((inv) => (
            <div key={inv.id} className="ui-mock-list-row">
              <span className="ui-mock-list-id">{inv.id}</span>
              <span className="ui-mock-list-amt">{inv.amt}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function InteractiveSyncMock({
  interactive = false,
}: {
  interactive?: boolean
}) {
  const [mode, setMode] = useState<'probes' | 'cron'>('probes')
  const [selectedRegion, setSelectedRegion] = useState('Singapore')

  const regions = [
    { name: 'Singapore', ms: '24ms', status: '99.99%' },
    { name: 'Mumbai', ms: '31ms', status: '100%' },
    { name: 'Frankfurt', ms: '118ms', status: '99.98%' },
    { name: 'Tokyo', ms: '62ms', status: '100%' },
  ]

  return (
    <div className="ui-mock ui-mock--sync">
      <div className="ui-mock-topbar">
        <span className="ui-mock-label">PULSEGRID OPS · {selectedRegion.toUpperCase()}</span>
        <div className="ui-mock-switch">
          <button
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setMode('probes')}
            className={`ui-mock-subtab${mode === 'probes' ? ' ui-mock-subtab--active' : ''}`}
          >
            30s Probes
          </button>
          <button
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setMode('cron')}
            className={`ui-mock-subtab${mode === 'cron' ? ' ui-mock-subtab--active' : ''}`}
          >
            Cron Heartbeat
          </button>
        </div>
      </div>

      <div className="ui-mock-region-grid">
        {regions.map((region) => (
          <button
            key={region.name}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setSelectedRegion(region.name)}
            className={`ui-mock-region${selectedRegion === region.name ? ' ui-mock-region--active' : ''}`}
          >
            <div className="ui-mock-region-top">
              <span>{region.name}</span>
              <span style={{ color: 'var(--accent-cyan)' }}>
                {mode === 'probes' ? region.ms : 'OK'}
              </span>
            </div>
            <div className="ui-mock-region-sub">Uptime {region.status}</div>
          </button>
        ))}
      </div>

      <div className="ui-mock-heartbeat-bar">
        {Array.from({ length: 24 }).map((_, idx) => (
          <span
            key={idx}
            className="ui-mock-tick"
            style={{
              background:
                idx === 17 && mode === 'probes'
                  ? 'var(--accent-amber)'
                  : 'var(--accent-cyan)',
            }}
          />
        ))}
      </div>
    </div>
  )
}

function InteractiveWorkspaceMock({
  interactive = false,
}: {
  interactive?: boolean
}) {
  const [checks, setChecks] = useState([true, true, false])
  const items = [
    'Tag release build & verify SHA-256 checksums',
    'Publish signed Windows/macOS binaries',
    'Trigger customer license portal sync',
  ]

  function toggle(idx: number) {
    if (!interactive) return
    setChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))
  }

  return (
    <div className="ui-mock ui-mock--workspace">
      <div className="ui-mock-sidebar">
        <div className="ui-mock-label">VAULT / RUNBOOKS</div>
        <div className="ui-mock-nav-item ui-mock-nav-item--active">
          <span>release-checklist.md</span>
        </div>
        <div className="ui-mock-nav-item">
          <span>nginx-ssl-setup.md</span>
        </div>
        <div className="ui-mock-nav-item">
          <span>esewa-webhook-sop.md</span>
        </div>
      </div>

      <div className="ui-mock-main">
        <div className="ui-mock-label" style={{ color: 'var(--accent-cyan)' }}>
          # Release Deployment SOP
        </div>
        <div className="ui-mock-checklist">
          {items.map((label, idx) => (
            <button
              key={label}
              type="button"
              disabled={!interactive}
              onClick={() => toggle(idx)}
              className="ui-mock-check-row"
            >
              <span
                className={`ui-mock-checkbox${checks[idx] ? ' ui-mock-checkbox--checked' : ''}`}
              >
                {checks[idx] ? '✓' : ''}
              </span>
              <span
                style={{
                  textDecoration: checks[idx] ? 'line-through' : 'none',
                  opacity: checks[idx] ? 0.65 : 1,
                }}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function ProductPreview({
  src,
  alt,
  variant,
  codename,
  interactive = false,
}: ProductPreviewProps) {
  const [imgFailed, setImgFailed] = useState(false)

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={alt}
        className="preview-img"
        onError={() => setImgFailed(true)}
      />
    )
  }

  if (variant === 'terminal') {
    return <InteractiveTerminalMock codename={codename} interactive={interactive} />
  }
  if (variant === 'analytics') {
    return <InteractiveAnalyticsMock interactive={interactive} />
  }
  if (variant === 'sync') {
    return <InteractiveSyncMock interactive={interactive} />
  }
  return <InteractiveWorkspaceMock interactive={interactive} />
}
