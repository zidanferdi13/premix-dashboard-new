import { FlaskConical } from 'lucide-react'
import { useMemo } from 'react'
import { useMo } from '../../store/useMo'
import { ADITIF_ENABLED } from '../../constants'
import { Badge } from '../common/Ui'
import './CardScaleDetail.css'

// Kolom tampil. Aditif mati sampai VITE_ADITIF_ENABLED=true.
// Cocokkan lewat substring product_nrm ("Kapur", "Semen", "Premix Aditif" -> "Aditif").
const COLUMNS = ['Kapur', 'Semen', ...(ADITIF_ENABLED ? ['Aditif'] : [])]

const toColumn = (name = '') => COLUMNS.find((c) => name.includes(c)) ?? null

const toNumber = (val) => Number(String(val ?? '').replace(',', '.'))

const formatNumber = (val) => {
    const num = toNumber(val)
    if (val == null || !Number.isFinite(num)) return '-'
    return num.toLocaleString('id-ID', {
        minimumFractionDigits: Number.isInteger(num) ? 0 : 1,
        maximumFractionDigits: 1
    })
}

export function CardScaleDetail() {
    const { batchData } = useMo()

    // Pivot: 1 baris = 1 seq/batch, kolom = produk
    const rows = useMemo(() => {
        const products = [...(batchData?.data?.products || [])]
            .filter((p) => toNumber(p.qty) > 0)
            .sort((a, b) => new Date(a.waktu) - new Date(b.waktu))

        const seqPerColumn = {}
        const byBatch = {}
        for (const p of products) {
            const col = toColumn(p.produk_name)
            if (!col) continue
            // seq naik per produk, sama dengan logika struk di CardActiveMo
            const n = (seqPerColumn[col] = (seqPerColumn[col] || 0) + 1)
            byBatch[n] = { ...byBatch[n], seq: n, [col]: p.qty }
        }
        return Object.values(byBatch).sort((a, b) => a.seq - b.seq)
    }, [batchData])

    return (
        <section className="csd-panel">
            <header className="csd-header">
                <h3 className="csd-title">
                    <FlaskConical size={17} />
                    Scale Detail
                </h3>
                <Badge className="csd-badge">MO DETAIL</Badge>
            </header>

            {rows.length === 0 ? (
                <div className="csd-empty">Belum ada detail transaksi untuk MO aktif.</div>
            ) : (
                <div className="csd-table-wrap">
                    <table className="csd-table">
                        <thead>
                            <tr>
                                <th>Seq / Batch</th>
                                {COLUMNS.map((c) => <th key={c}>{c}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.seq}>
                                    <td>{row.seq}</td>
                                    {COLUMNS.map((c) => <td key={c}>{formatNumber(row[c])}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    )
}
