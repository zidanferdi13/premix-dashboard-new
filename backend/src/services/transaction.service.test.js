const test = require('node:test')
const assert = require('node:assert/strict')

// transaction.service -> config/db langsung connect ke MySQL; stub supaya test tidak butuh DB
let insertParams
const conn = {
  async beginTransaction() {},
  async commit() {},
  async rollback() {},
  release() {},
  async execute(sql, params) {
    if (sql.includes('SELECT')) return [[{ next: 7 }]]
    insertParams = params
    return [{ insertId: 1 }]
  }
}
const dbPath = require.resolve('../config/db')
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { getConnection: async () => conn } }

const { insertTransaction } = require('./transaction.service')
const base = { premix_temp_detail_id: 'D', t_mo_id: 'M' }

test('aditif: sequence client dipakai, nomor_lot disimpan', async () => {
  const [a] = await insertTransaction({ ...base, product_nrm: 'Premix Aditif', qty: '1', sequence: '2', nomor_lot: 'L-9' })
  assert.equal(a.sequence, 2)
  assert.ok(insertParams.includes('L-9'))
})

test('kapur/semen: sequence dihitung server, nomor_lot null', async () => {
  const [k] = await insertTransaction({ ...base, product_nrm: 'Kapur', qty: '10', sequence: '1' })
  assert.equal(k.sequence, 7)
  assert.equal(insertParams.at(-1), null)
})
