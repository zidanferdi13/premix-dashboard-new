import test from 'node:test'
import assert from 'node:assert/strict'
import { buildScaleRows, findAditifDetail, lotOf, missingLots } from './scaleRows.js'

const p = (produk_name, qty, waktu, extra = {}) => ({ produk_name, qty, waktu, seq: 1, nomor_lot: 'undefined', ...extra })
const products = [
    p('WAN Semen', '180', '2026-12-23 14:49'),
    p('WAN Semen', '183', '2026-12-23 14:34'),
    p('WAN Kapur', '15', '2026-12-23 14:26'),
    p('Premix Aditif', '1', '2026-12-23 15:00', { seq: '2', nomor_lot: 'L-2' }),
]

test('kapur/semen dinomori dari urutan waktu, aditif dari seq ERP', () => {
    assert.deepEqual(buildScaleRows(products, { aditif: true }), [
        { seq: 1, Semen: '183', Kapur: '15' },
        { seq: 2, Semen: '180', Aditif: 'L-2' },
    ])
    assert.equal(buildScaleRows(products, { aditif: false })[1].Aditif, undefined)
})

test('lotOf menganggap "undefined"/"null"/spasi kosong', () => {
    for (const v of [undefined, null, '', '  ', 'undefined', 'null']) assert.equal(lotOf({ nomor_lot: v }), '')
    assert.equal(lotOf({ nomor_lot: ' L-1 ' }), 'L-1')
})

test('missingLots menghitung baris tanpa lot sampai target', () => {
    const rows = [{ seq: 1 }, { seq: 2, Aditif: 'x' }, { seq: 3 }]
    assert.equal(missingLots(rows, 2), 1)
    assert.equal(missingLots(rows, 0), 2)
})

test('findAditifDetail cari dari product_nrm', () => {
    assert.equal(findAditifDetail([{ product_nrm: 'Kapur' }, { product_nrm: 'Premix Aditif', qty: 3 }]).qty, 3)
    assert.equal(findAditifDetail(undefined), undefined)
})
