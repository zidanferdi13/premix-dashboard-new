import { Link } from 'react-router-dom'
import { Card } from '../components/common/Ui'

function NotFoundPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <Card style={{ textAlign: 'center', maxWidth: 420 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-brand)' }}>404</div>
        <h1 style={{ fontSize: 'var(--text-lg)', margin: '8px 0 4px' }}>Halaman Tidak Ditemukan</h1>
        <p style={{ color: 'var(--color-ink-3)', marginBottom: 'var(--space-4)' }}>Alamat yang kamu buka tidak ada.</p>
        <Link to="/" className="ui-btn ui-btn--brand">Kembali ke Dashboard</Link>
      </Card>
    </div>
  )
}

export default NotFoundPage
