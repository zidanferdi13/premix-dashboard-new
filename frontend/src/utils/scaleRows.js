// Logika baris Scale Detail. Tanpa import supaya bisa dites dengan `node --test`.

// ERP mengembalikan string "undefined" untuk transaksi tanpa nomor_lot
export const lotOf = (item) => {
    const lot = String(item?.nomor_lot ?? '').trim()
    return lot === 'undefined' || lot === 'null' ? '' : lot
}

export const isAditif = (name) => Boolean(name?.includes('Aditif'))

export const findAditifDetail = (detail) => detail?.find((d) => isAditif(d.product_nrm))

const toNumber = (val) => Number(String(val ?? '').replace(',', '.'))

// Kapur/semen: nomor baris = urutan waktu per produk (seq ERP selalu 1, tidak bisa dipakai).
// Aditif: nomor baris = seq ERP, karena lot boleh diisi tidak berurutan.
export function buildScaleRows(products, { aditif }) {
    const sorted = [...(products || [])]
        .filter((p) => toNumber(p.qty) > 0)
        .sort((a, b) => new Date(a.waktu) - new Date(b.waktu))

    const count = {}
    const rows = {}
    const put = (seq, col, value) => { rows[seq] = { ...rows[seq], seq, [col]: value } }

    for (const p of sorted) {
        if (isAditif(p.produk_name)) {
            const seq = Number(p.seq)
            if (aditif && lotOf(p) && seq > 0) put(seq, 'Aditif', lotOf(p))
            continue
        }
        const col = ['Kapur', 'Semen'].find((c) => p.produk_name?.includes(c))
        if (col) put((count[col] = (count[col] || 0) + 1), col, p.qty)
    }
    return Object.values(rows).sort((a, b) => a.seq - b.seq)
}

// Target lot MO. Selain bilangan bulat positif dianggap tidak diketahui (0), supaya tombol tidak hilang diam-diam.
export const toTarget = (qty) => {
    const n = toNumber(qty)
    return Number.isInteger(n) && n > 0 ? n : 0
}

// Baris yang lot aditifnya belum diisi, dibatasi target lot MO (target tidak diketahui = semua baris)
export const missingLots = (rows, target) =>
    rows.filter((r) => !r.Aditif && r.seq <= (toTarget(target) || Infinity)).length

// Simpan lot lalu baca ulang. Hasil ditentukan dari data ERP, bukan dari POST:
// ok = lot tampil di barisnya (termasuk POST timeout yang sebenarnya commit), failed = POST gagal,
// missing = POST sukses tapi lot tidak muncul, stale = tidak bisa baca ulang.
export async function saveLotFlow(payload, { post, reread }) {
    let posted = true
    try { await post(payload) } catch { posted = false }

    let data
    try { data = await reread() } catch { return { status: 'stale' } }

    const row = buildScaleRows(data?.data?.products, { aditif: true }).find((r) => r.seq === Number(payload.sequence))
    if (row?.Aditif === payload.nomor_lot) return { status: 'ok', data }
    return { status: posted ? 'missing' : 'failed', data }
}
