import { FlaskConical } from 'lucide-react'
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useMo } from '../../store/useMo'
import { ADITIF_ENABLED } from '../../constants'
import { addTransactionPlant, recordTransactionLocal } from '../../services/api'
import { buildScaleRows, findAditifDetail, saveLotFlow, toTarget } from '../../utils/scaleRows'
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
    const [blocked, setBlocked] = useState(null) // batchData yang tidak bisa dipercaya setelah simpan bermasalah

    // Pivot: 1 baris = 1 seq/batch, kolom = produk
    const rows = useMemo(
        () => buildScaleRows(batchData?.data?.products, { aditif: ADITIF_ENABLED }),
        [batchData]
    )

    const t_mo_id = moData?.data?.t_mo_id
    const aditif = findAditifDetail(moData?.data?.detail)
    const totalLot = toTarget(aditif?.qty)
    const stale = blocked !== null && blocked === batchData // data baru apa pun membuka blokir
    // Saat ganti MO, batchData lama masih tampil: jangan boleh input lot ke baris MO lain
    const fresh = Boolean(t_mo_id) && batchData?.data?.t_mo_id === t_mo_id
    const canInput = (row) => fresh && !stale && aditif?.premix_temp_detail_id != null && row.seq <= (totalLot || Infinity)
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
        const { status, data } = await saveLotFlow(payload, {
            post: addTransactionPlant,
            reread: () => refreshBatch(t_mo_id)
        })

        if (status === 'ok') {
            toast.success('Lot tersimpan')
            recordTransactionLocal(payload).catch((e) => console.error('Gagal catat lot lokal:', e?.message))
        } else if (status === 'failed') {
            toast.error('Gagal simpan lot, cek tabel sebelum input ulang')
        } else {
            setBlocked(data ?? batchData)
            toast.error(status === 'missing'
                ? `Lot terkirim tapi tidak muncul di seq ${payload.sequence}. Cek ERP, jangan input ulang`
                : 'Data belum ter-refresh, tekan Muat ulang sebelum input lagi', { duration: 8000 })
        }
        setTarget(null) // ditutup setelah baca ulang supaya tombolnya tidak bisa diklik lagi
    }

    const reload = () => refreshBatch(t_mo_id).catch(() => toast.error('Gagal memuat data'))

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
                {stale && <button className="ui-btn ui-btn--ghost csd-lot-btn" onClick={reload}>Muat ulang</button>}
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
