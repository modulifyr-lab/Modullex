'use client'

import { useState } from 'react'
import { Monitor } from 'lucide-react'

interface ProductPreviewProps {
  src?: string
  alt: string
  title?: string
  onLoadError?: () => void
}

export default function ProductPreview({
  src,
  alt,
  title,
  onLoadError,
}: ProductPreviewProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const imgFailed = Boolean(src && failedSrc === src)

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="preview-img"
        onError={() => {
          setFailedSrc(src)
          onLoadError?.()
        }}
      />
    )
  }

  return (
    <div className="preview-fallback" role="img" aria-label={alt}>
      <Monitor size={22} className="preview-fallback-icon" aria-hidden="true" />
      <div className="preview-fallback-title">{title ?? alt}</div>
      <div className="preview-fallback-note">
        Screenshots are not published yet. Download the 14-day free trial when available.
      </div>
    </div>
  )
}
