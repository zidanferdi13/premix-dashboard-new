const test = require('node:test')
const assert = require('node:assert/strict')

const { addTransactionPlant, withLocalRecord } = require('./erpClient.service')

test('POSTs JSON payload to ERP addTransactionPlant', async () => {
  let seen
  const fetchImpl = async (url, opts) => { seen = { url, opts }; return { ok: true, status: 201 } }
  await addTransactionPlant({ qty: '1' }, { erpApiUrl: 'http://erp', fetchImpl })
  assert.equal(seen.url, 'http://erp/timbangan/addTransactionPlant')
  assert.equal(seen.opts.method, 'POST')
  assert.equal(seen.opts.body, '{"qty":"1"}')
  assert.equal(seen.opts.headers['Content-Type'], 'application/json')
})

test('throws on non-2xx', async () => {
  const fetchImpl = async () => ({ ok: false, status: 500, text: async () => 'boom' })
  await assert.rejects(addTransactionPlant({}, { erpApiUrl: 'http://erp', fetchImpl }), /ERP 500: boom/)
})

test('connection refused is retryable (request never reached ERP)', async () => {
  const fetchImpl = async () => { throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } }) }
  await assert.rejects(addTransactionPlant({}, { erpApiUrl: 'http://erp', fetchImpl }), (e) => e.retryable === true)
})

test('timeout, reset and non-2xx are NOT retryable (ERP may have committed)', async () => {
  const timeout = async () => { throw Object.assign(new Error('timeout'), { name: 'TimeoutError' }) }
  await assert.rejects(addTransactionPlant({}, { erpApiUrl: 'http://erp', fetchImpl: timeout }), (e) => !e.retryable)
  const reset = async () => { throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } }) }
  await assert.rejects(addTransactionPlant({}, { erpApiUrl: 'http://erp', fetchImpl: reset }), (e) => !e.retryable)
  const s500 = async () => ({ ok: false, status: 500, text: async () => '' })
  await assert.rejects(addTransactionPlant({}, { erpApiUrl: 'http://erp', fetchImpl: s500 }), (e) => !e.retryable)
})

test('record runs after send; record failure does not reject', async () => {
  const calls = []
  await withLocalRecord(async () => calls.push('send'), async () => { calls.push('record'); throw new Error('db') }, () => {})({})
  assert.deepEqual(calls, ['send', 'record'])
})

test('failed send is not recorded and keeps retryable', async () => {
  let recorded = false
  const boom = Object.assign(new Error('x'), { retryable: true })
  await assert.rejects(withLocalRecord(async () => { throw boom }, async () => { recorded = true })({}), (e) => e === boom)
  assert.equal(recorded, false)
})
