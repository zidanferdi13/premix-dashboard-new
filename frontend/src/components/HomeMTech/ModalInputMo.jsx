import { useState } from 'react'
import { useMo } from '../../store/useMo'

export function ModalInputMo({ onClose }) {
    const { searchMo, loading } = useMo()
    const [value, setValue] = useState('')
    const [error, setError] = useState(null)

    const submit = async () => {
        if (!value.trim()) return
        const res = await searchMo(value)
        if (!res.success) setError(res.message)
        // sukses: moNumber terisi, parent otomatis tutup modal
    }

    return (
        <div className="ui-overlay">
            <div className="ui-modal">
                <div className="ui-modal__head">Timbangan terisi, nomor MO belum ada</div>
                <div className="ui-modal__body">
                    <input
                        autoFocus
                        className="ui-input"
                        placeholder="Ketik nomor MO..."
                        value={value}
                        onChange={(e) => { setValue(e.target.value); setError(null) }}
                        onKeyDown={(e) => e.key === 'Enter' && submit()}
                        disabled={loading}
                    />
                    {error && <span className="ui-modal__error">{error}</span>}
                </div>
                <div className="ui-modal__foot">
                    <button className="ui-btn ui-btn--ghost" onClick={onClose} disabled={loading}>Tutup</button>
                    <button className="ui-btn ui-btn--brand" onClick={submit} disabled={loading || !value.trim()}>{loading ? 'Mencari...' : 'Cari'}</button>
                </div>
            </div>
        </div>
    )
}
