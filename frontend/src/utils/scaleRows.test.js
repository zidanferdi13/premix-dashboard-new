import test from 'node:test'
import assert from 'node:assert/strict'
import { buildScaleRows, findAditifDetail, lotOf, missingLots, saveLotFlow, toTarget } from './scaleRows.js'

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

test('toTarget hanya menerima bilangan bulat positif', () => {
    assert.equal(toTarget('10.000'), 10)
    for (const v of ['0.5', '1.250', '-2', 0, '', undefined, 'abc']) assert.equal(toTarget(v), 0)
    assert.equal(missingLots([{ seq: 1 }, { seq: 2 }], '0.5'), 2)
})

const payload = { sequence: '2', nomor_lot: 'L-2' }
const withLot = { data: { products: [{ produk_name: 'Premix Aditif', qty: '1', seq: 2, nomor_lot: 'L-2' }] } }
const without = { data: { products: [] } }
const ok = async () => {}
const fail = async () => { throw new Error('timeout') }

test('saveLotFlow: status ditentukan dari data yang dibaca ulang, bukan dari POST saja', async () => {
    const run = (post, reread) => saveLotFlow(payload, { post, reread })
    assert.deepEqual(await run(ok, async () => withLot), { status: 'ok', data: withLot })
    assert.deepEqual(await run(fail, async () => withLot), { status: 'ok', data: withLot }) // timeout tapi ERP commit
    assert.deepEqual(await run(fail, async () => without), { status: 'failed', data: without })
    assert.deepEqual(await run(ok, async () => without), { status: 'missing', data: without }) // ERP tidak simpan seq
    assert.deepEqual(await run(ok, fail), { status: 'stale' })
    assert.deepEqual(await run(fail, fail), { status: 'stale' })
})
