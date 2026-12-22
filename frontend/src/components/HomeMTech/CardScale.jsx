import { CheckCircle } from 'lucide-react'
import './CardScale.css'

export function CardScale({ variant, label, range, weight, material, target, statusText, act_qty, status }) {
  const pct = target ? Math.min((parseFloat(act_qty) / parseFloat(target)) * 100, 100) : 0

  return (
    <div className={`cs-panel cs-panel--${variant}`}>
      <div className="cs-panel-header">
        <div className="cs-header-left">
          <span className={`cs-label cs-label--${variant}`}>{label}</span>
          <span className="cs-range">{range}</span>
        </div>
        <div className={`cs-status-badge${status === 'Selesai' ? ' cs-status-badge--done' : status?.startsWith('Processing') ? ' cs-status-badge--busy' : ''}`}>
          <span className="cs-status-dot" />
          {status ?? 'GOYANG'}
        </div>
      </div>

      <div className="cs-material-label">— {material ?? 'Bahan Material'} —</div>

      <div className="cs-weight-area">
        <div className="cs-weight-display">
          <span className={`cs-digits cs-digits--${variant}`}>
            {weight}
          </span>
          <span className="cs-unit">kg</span>
        </div>
      </div>

      <div className="cs-target-row">
        <span className="cs-target-label">TARGET</span>
        <span className="cs-target-dash">—</span>
        <span className="cs-target-value">
          {target ? `${parseFloat(target).toFixed(2)} kg` : '— kg'}
        </span>
      </div>

      <div className="cs-progress-track">
        <div
          className={`cs-progress-fill cs-progress-fill--${variant}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="cs-panel-footer">
        <span className="cs-footer-status">{statusText ?? 'Menunggu data...'}</span>
        <button className="cs-confirm-btn">
          <CheckCircle size={13} />
          Konfirmasi
        </button>
      </div>
    </div>
  )
}
