import { createContext, useEffect, useRef, useState } from 'react'
import { findMoPlant, findOneWeight, nomorMO, refreshDataWeight, setActiveMo, clearActiveMo } from '../services/api'
import { VARIANT_PRODUCT } from '../constants'
import moment from 'moment'

export const MoContext = createContext(null)

export function MoProvider({ children }) {
    const [moData, setMoData] = useState(null)   // full response.data
    const [moNumber, setMoNumber] = useState(null)   // string nomor MO
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [historyData, setHistoryData] = useState(null) // data history MO
    const [batchData, setBatchData] = useState(null) // data timbang per batch (findOneWeight)
    const hasFetched = useRef(false)  // pastikan fetch hanya sekali

    const fetchTodayMo = async () => {
        // Kalau sudah ada data atau sedang/sudah fetch, stop
        if (moNumber || hasFetched.current) return
        hasFetched.current = true
        setLoading(true)
        setError(null)
        try {
            const today = moment().format('YYYY-MM-DD')
            const response = await findMoPlant(today)
            if (response.status === 200 && response.data?.moNumber) {
                setMoNumber(response.data.moNumber)
                setMoData(response.data)
            } else {
                // UI tidak punya MO aktif -> backend jangan lanjut kirim ke MO lama (tersimpan di DB, selamat dari restart)
                clearActiveMo().catch((e) => console.error('Gagal clear MO aktif di backend:', e?.message))
            }
        } catch (err) {
            setError('Gagal memuat data MO')
            hasFetched.current = false  // boleh retry kalau error
        } finally {
            setLoading(false)
        }
    }

    const searchMo = async (nomor) => {
        const trimmed = nomor?.trim()
        if (!trimmed) return { success: false, message: 'Nomor MO kosong' }
        setLoading(true)
        setError(null)
        try {
            const response = await nomorMO({ nomor: trimmed })
            if (response.status === 200 && response.data) {
                setMoNumber(trimmed)
                setMoData(response.data)
                console.log("data MO", response.data)
                const t_mo_id = response.data?.data?.t_mo_id
                if (t_mo_id) {
                    await historyMO(t_mo_id)  // langsung fetch detail MO setelah dapat nomor
                }
                return { success: true, moNumber: trimmed, data: response.data }
            } else {
                const msg = 'MO tidak ditemukan'
                setError(msg)
                return { success: false, message: msg }
            }
        } catch (err) {
            const msg = 'Gagal mencari MO'
            setError(msg)
            return { success: false, message: msg }
        } finally {
            setLoading(false)
        }
    }

    // Baca ulang data per batch dan tunggu hasilnya (dipakai setelah simpan lot aditif)
    const refreshBatch = async (t_mo_id) => {
        const response = await findOneWeight(t_mo_id)
        setBatchData(response.data)
        return response.data
    }

    const historyMO = async (t_mo_id) => {
        const trimmed = t_mo_id?.trim()
        if (!trimmed) return { success: false, message: 'Nomor MO kosong' }
        setLoading(true)
        setError(null)
        try {
            // data per batch untuk Scale Detail; gagal tidak boleh ganggu historyData
            findOneWeight(trimmed).then((r) => setBatchData(r.data)).catch(() => setBatchData(null))
            const response = await refreshDataWeight(trimmed)
            if (response.status === 200 && response.data) {
                setHistoryData(response.data)
                console.log('History MO data:', response.data);
                return { success: true, data: response.data }
            } else {
                const msg = 'MO tidak ditemukan'
                setError(msg)
                return { success: false, message: msg }
            }
        } catch (err) {
            const msg = 'Gagal mencari MO'
            setError(msg)
            return { success: false, message: msg }
        } finally {
            setLoading(false)
        }
    }

    // Daftarkan MO aktif ke backend tiap moData berubah. Backend idempoten (set lalu clear sisa),
    // jadi re-sync aman dan menyembuhkan kalau backend sempat mati. Ada di provider (atas Routes): pindah halaman tidak berpengaruh.
    useEffect(() => {
        const t_mo_id = moData?.data?.t_mo_id
        if (!t_mo_id) return
        const detail = moData.data.detail || []
        const items = Object.entries(VARIANT_PRODUCT)
            .map(([variant, product_nrm]) => ({
                variant,
                product_nrm,
                premix_temp_detail_id: detail.find((d) => d.product_nrm === product_nrm)?.premix_temp_detail_id
            }))
            .filter((it) => it.premix_temp_detail_id != null)
            .map((it) => ({ ...it, premix_temp_detail_id: String(it.premix_temp_detail_id) }))
        setActiveMo({ mo_number: moNumber, t_mo_id: String(t_mo_id), items })
            .catch((err) => console.error('Gagal daftar MO aktif ke backend:', err?.message))
    }, [moData])

    const clearMo = () => {
        clearActiveMo().catch((err) => console.error('Gagal clear MO aktif di backend:', err?.message))
        setMoNumber(null)
        setMoData(null)
        setBatchData(null)
        setError(null)
    }

    return (
        <MoContext.Provider value={{ moData, moNumber, historyData, batchData, loading, error, fetchTodayMo, searchMo, historyMO, refreshBatch, clearMo }}>
            {children}
        </MoContext.Provider>
    )
}
