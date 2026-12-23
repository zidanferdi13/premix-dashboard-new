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

// Baris yang lot aditifnya belum diisi, dibatasi target lot MO (target tidak valid = semua baris)
export const missingLots = (rows, target) =>
    rows.filter((r) => !r.Aditif && r.seq <= (Number(target) || Infinity)).length
