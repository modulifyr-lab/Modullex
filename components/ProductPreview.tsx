'use client'

import { useState } from 'react'
import type { PreviewVariant } from '@/lib/types'

interface ProductPreviewProps {
  src?: string
  alt: string
  variant: PreviewVariant
  codename?: string
  title?: string
}

function ErpArchitecturePreview({
  codename = 'MLX-01',
  title = 'Executive BI & Financial Trends',
}: {
  codename?: string
  title?: string
}) {
  return (
    <div className="ui-mock ui-mock--workspace" aria-label={title}>
      <div className="ui-mock-sidebar">
        <div className="ui-mock-label">{codename} · APEXTEK ERP</div>
        <div className="ui-mock-nav-item ui-mock-nav-item--active">
          <span>Executive BI</span>
        </div>
        <div className="ui-mock-nav-item">
          <span>Inventory &amp; BOM</span>
        </div>
        <div className="ui-mock-nav-item">
          <span>General Ledger</span>
        </div>
        <div className="ui-mock-nav-item">
          <span>Projects &amp; Gantt</span>
        </div>
        <div className="ui-mock-nav-item">
          <span>CRM Pipeline</span>
        </div>
        <div className="ui-mock-nav-item">
          <span>HR &amp; RBAC</span>
        </div>
      </div>

      <div className="ui-mock-main">
        <div className="ui-mock-topbar">
          <span className="ui-mock-label" style={{ color: 'var(--accent-cyan)' }}>
            {title}
          </span>
          <span className="ui-mock-status">127.0.0.1 LOCAL</span>
        </div>

        <div className="ui-mock-kpis">
          <div className="ui-mock-kpi">
            <div className="ui-mock-kpi-lbl">Revenue / Ledger</div>
            <div className="ui-mock-kpi-val" style={{ color: 'var(--accent-amber)' }}>
              GL Balanced
            </div>
          </div>
          <div className="ui-mock-kpi">
            <div className="ui-mock-kpi-lbl">BOM &amp; Orders</div>
            <div className="ui-mock-kpi-val" style={{ color: 'var(--accent-cyan)' }}>
              PO / SO Flow
            </div>
          </div>
          <div className="ui-mock-kpi">
            <div className="ui-mock-kpi-lbl">Workstations</div>
            <div className="ui-mock-kpi-val" style={{ color: 'var(--accent-emerald)' }}>
              Obsidian Glass
            </div>
          </div>
        </div>

        <div className="ui-mock-split">
          <div className="ui-mock-chart">
            {[46, 62, 54, 78, 70, 92, 84].map((height, idx) => (
              <div
                key={idx}
                className={`ui-mock-bar${idx >= 5 ? ' ui-mock-bar--active' : ''}`}
                style={{ height: `${height}%`, cursor: 'default' }}
              />
            ))}
          </div>

          <div className="ui-mock-list">
            <div className="ui-mock-list-row">
              <span className="ui-mock-list-id">Quote → Sales Order</span>
              <span className="ui-mock-list-amt">Auto GL</span>
            </div>
            <div className="ui-mock-list-row">
              <span className="ui-mock-list-id">Gantt Critical Path</span>
              <span className="ui-mock-list-amt">14d Grid</span>
            </div>
            <div className="ui-mock-list-row">
              <span className="ui-mock-list-id">A4 PDF &amp; CSV</span>
              <span className="ui-mock-list-amt">Offline</span>
            </div>
          </div>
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
  title,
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

  if (variant === 'erp') {
    return <ErpArchitecturePreview codename={codename} title={title ?? alt} />
  }

  return (
    <div className="ui-mock" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <span className="ui-mock-label">{title ?? alt}</span>
    </div>
  )
}
