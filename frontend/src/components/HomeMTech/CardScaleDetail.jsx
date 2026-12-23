import { FlaskConical } from 'lucide-react'
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useMo } from '../../store/useMo'
import { ADITIF_ENABLED } from '../../constants'
import { addTransactionPlant, recordTransactionLocal } from '../../services/api'
import { buildScaleRows, findAditifDetail } from '../../utils/scaleRows'
import { ModalLotAditif } from './ModalLotAditif'
import { Badge } from '../common/Ui'
import './CardScaleDetail.css'

// Kolom tampil. Aditif mati sampai VITE_ADITIF_ENABLED=true.
const COLUMNS = ['Kapur', 'Semen', ...(ADITIF_ENABLED ? ['Aditif'] : [])]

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
    const { moData, batchData, refreshBatch } = useMo()
    const [target, setTarget] = useState(null) // { seq, t_mo_id } baris yang sedang diinput lotnya

    // Pivot: 1 baris = 1 seq/batch, kolom = produk
    const rows = useMemo(
        () => buildScaleRows(batchData?.data?.products, { aditif: ADITIF_ENABLED }),
        [batchData]
    )

    const t_mo_id = moData?.data?.t_mo_id
    const aditif = findAditifDetail(moData?.data?.detail)
    const totalLot = Number(aditif?.qty) || 0
    // Saat ganti MO, batchData lama masih tampil: jangan boleh input lot ke baris MO lain
    const fresh = Boolean(t_mo_id) && batchData?.data?.t_mo_id === t_mo_id
    const canInput = (row) => fresh && aditif?.premix_temp_detail_id != null && row.seq <= (totalLot || Infinity)
    const modalOpen = target?.t_mo_id === t_mo_id && fresh && !rows.find((r) => r.seq === target?.seq)?.Aditif

    const saveLot = async (nomor_lot) => {
        const payload = {
            premix_temp_detail_id: String(aditif.premix_temp_detail_id),
            t_mo_id: String(t_mo_id),
            product_nrm: aditif.product_nrm,
            qty: '1',
            sequence: String(target.seq),
            nomor_lot
        }
        let saved = false
        try {
            await addTransactionPlant(payload)
            saved = true
            toast.success('Lot tersimpan')
            recordTransactionLocal(payload).catch((e) => console.error('Gagal catat lot lokal:', e?.message))
        } catch {
            toast.error('Gagal simpan lot, cek tabel sebelum input ulang')
        }
        // Selalu baca ulang: kalau timeout tapi ERP sudah commit, lot tetap muncul
        await refreshBatch(t_mo_id).catch(() => toast.error('Data belum ter-refresh, tekan Refresh sebelum input lagi'))
        if (saved) setTarget(null) // ditutup setelah refresh supaya tombolnya tidak bisa diklik lagi
    }

    const header = (c) => c === 'Aditif' && fresh && totalLot
        ? `Aditif ${rows.filter((r) => r.Aditif).length}/${totalLot} lot`
        : c

    const cell = (row, c) => {
        if (c !== 'Aditif') return formatNumber(row[c])
        if (row.Aditif) return row.Aditif
        if (!canInput(row)) return '-'
        return (
            <button
                className="ui-btn ui-btn--ghost csd-lot-btn"
                aria-label={`Input lot aditif seq ${row.seq}`}
                onClick={() => setTarget({ seq: row.seq, t_mo_id })}
            >
                Input Lot
            </button>
        )
    }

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
                                {COLUMNS.map((c) => <th key={c}>{header(c)}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.seq}>
                                    <td>{row.seq}</td>
                                    {COLUMNS.map((c) => <td key={c}>{cell(row, c)}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {modalOpen && (
                <ModalLotAditif key={target.seq} seq={target.seq} onSave={saveLot} onClose={() => setTarget(null)} />
            )}
        </section>
    )
}
