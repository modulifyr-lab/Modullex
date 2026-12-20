import { ShieldAlert } from 'lucide-react'
import { CLAIMS } from '@/lib/claims'

export default function SecurityNote() {
  return (
    <div className="security-note-box">
      <div className="security-note-head">
        <ShieldAlert
          size={17}
          style={{ color: 'var(--accent-amber)', flexShrink: 0 }}
          aria-hidden="true"
        />
        <h3>Installer Verification Note</h3>
      </div>
      <p className="security-note-lead">
        Installers served from our releases host include SHA-256 checksums when published
        in the release manifest. If an installer is not yet code-signed with an EV
        certificate, Windows SmartScreen may display an unknown publisher prompt.
      </p>
      <div className="security-steps-grid">
        <div className="security-step-card">
          <div className="security-step-os">Windows (SmartScreen)</div>
          <p>
            1. Click <strong>More info</strong> on the SmartScreen prompt.
            <br />
            2. Click <strong>Run anyway</strong> only after verifying the SHA-256 checksum.
          </p>
        </div>
        {CLAIMS.stockbillMacBuildConfirmed && (
          <div className="security-step-card">
            <div className="security-step-os">macOS (Gatekeeper)</div>
            <p>
              1. Open <strong>System Settings → Privacy &amp; Security</strong> after first
              launch.
              <br />
              2. Click <strong>Open Anyway</strong> after verifying the SHA-256 checksum.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
