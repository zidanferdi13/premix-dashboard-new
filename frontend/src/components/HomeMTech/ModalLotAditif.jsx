import { useRef, useState } from 'react'
import { lotOf } from '../../utils/scaleRows'

export function ModalLotAditif({ seq, onSave, onClose }) {
    const [value, setValue] = useState('')
    const [saving, setSaving] = useState(false)
    const busy = useRef(false) // Enter ditekan dua kali sebelum re-render jangan sampai kirim dobel
    const lot = lotOf({ nomor_lot: value })

    const submit = async () => {
        if (!lot || busy.current) return
        // Lot yang sudah tersimpan tidak bisa diubah dari sini: minta operator cek salah ketik
        if (!window.confirm(`Simpan lot "${lot}" untuk seq ${seq}? Tidak bisa diubah.`)) return
        busy.current = true
        setSaving(true)
        try {
            await onSave(lot)
        } finally {
            busy.current = false
            setSaving(false)
        }
    }

    return (
        <div className="ui-overlay" onKeyDown={(e) => e.key === 'Escape' && !saving && onClose()}>
            <div className="ui-modal" role="dialog" aria-modal="true" aria-labelledby="lot-aditif-title">
                <div className="ui-modal__head" id="lot-aditif-title">Lot Aditif - Seq {seq}</div>
                <div className="ui-modal__body">
                    <input
                        autoFocus
                        className="ui-input"
                        aria-label="Nomor lot aditif"
                        placeholder="Ketik nomor lot..."
                        maxLength={64}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && submit()}
                        disabled={saving}
                    />
                </div>
                <div className="ui-modal__foot">
                    <button className="ui-btn ui-btn--ghost" onClick={onClose} disabled={saving}>Batal</button>
                    <button className="ui-btn ui-btn--brand" onClick={submit} disabled={saving || !lot}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
                </div>
            </div>
        </div>
    )
}
