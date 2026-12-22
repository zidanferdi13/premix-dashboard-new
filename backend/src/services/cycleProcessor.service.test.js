const test = require('node:test')
const assert = require('node:assert/strict')

const { createCycleProcessor } = require('./cycleProcessor.service')

const KAPUR = 'WAN Kapur 200 mesh (CaCO3) Curah'
const SEMEN = 'WAN Semen Abu-abu OPC Tipe I-Curah'

function makeStore({ last = {}, mo = true } = {}) {
  const state = {
    kapur: { last_cycle: last.kapur ?? null, activeMo: mo ? { t_mo_id: 'M1', mo_number: 'MO1', product_nrm: KAPUR, premix_temp_detail_id: 'D1' } : null },
    semen: { last_cycle: last.semen ?? null, activeMo: mo ? { t_mo_id: 'M1', mo_number: 'MO1', product_nrm: SEMEN, premix_temp_detail_id: 'D2' } : null }
  }
  return {
    state,
    async getState(v) { return { ...state[v] } },
    async setBaseline(v, c) { state[v].last_cycle = c },
    async claimCycle(v, c) {
      if (state[v].last_cycle === null || state[v].last_cycle < c) { state[v].last_cycle = c; return true }
      return false
    }
  }
}

function setup(opts = {}) {
  const store = opts.store || makeStore(opts)
  const sent = []
  const statuses = []
  const gate = opts.gate // optional promise controlling sleep
  const proc = createCycleProcessor({
    store,
    send: opts.send || (async (p) => { sent.push(p) }),
    sleep: async (ms) => { if (gate && ms === 3000) await gate },
    settleMs: 3000,
    onStatus: (v, s) => statuses.push([v, s]),
    log: () => {}
  })
  return { store, proc, sent, statuses }
}

test('first message is baseline only', async () => {
  const { store, proc, sent } = setup()
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.idle()
  assert.equal(sent.length, 0)
  assert.equal(store.state.kapur.last_cycle, 5)
})

test('restart with advanced cycle is baseline only', async () => {
  const { store, proc, sent } = setup({ last: { kapur: 3 } })
  await proc.onMessage({ BC1: 7, GW1: '100' })
  await proc.idle()
  assert.equal(sent.length, 0)
  assert.equal(store.state.kapur.last_cycle, 7)
})

test('cycle increase with weight and MO sends once', async () => {
  const { proc, sent, statuses } = setup()
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.onMessage({ BC1: 6, GW1: '120.5' })
  await proc.idle()
  assert.deepEqual(sent, [{
    premix_temp_detail_id: 'D1', t_mo_id: 'M1', product_nrm: KAPUR, qty: '120.5', sequence: '1'
  }])
  assert.deepEqual(statuses, [['kapur', 'Processing...'], ['kapur', 'Selesai']])
})

test('qty is latest weight after settle and same cycle repeated sends once', async () => {
  let open
  const gate = new Promise((r) => { open = r })
  const { proc, sent } = setup({ gate })
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.onMessage({ BC1: 6, GW1: '120' })
  await proc.onMessage({ BC1: 6, GW1: '250' })
  await proc.onMessage({ BC1: 6, GW1: '251' })
  open()
  await proc.idle()
  assert.equal(sent.length, 1)
  assert.equal(sent[0].qty, '251')
})

test('jump by more than 1 sends once', async () => {
  const { proc, sent } = setup()
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.onMessage({ BC1: 9, GW1: '100' })
  await proc.idle()
  assert.equal(sent.length, 1)
})

test('weight 0 consumes cycle without send', async () => {
  const { proc, sent } = setup()
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.onMessage({ BC1: 6, GW1: '0' })
  await proc.onMessage({ BC1: 6, GW1: '90' })
  await proc.idle()
  assert.equal(sent.length, 0)
})

test('no active MO consumes cycle without send', async () => {
  const { proc, sent, store } = setup({ mo: false })
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.onMessage({ BC1: 6, GW1: '100' })
  await proc.idle()
  assert.equal(sent.length, 0)
  assert.equal(store.state.kapur.last_cycle, 6)
})

test('send failure retries 3 times then Gagal and does not refire', async () => {
  let calls = 0
  const { proc, statuses } = setup({ send: async () => { calls++; throw Object.assign(new Error('erp down'), { retryable: true }) } })
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.onMessage({ BC1: 6, GW1: '100' })
  await proc.idle()
  await proc.onMessage({ BC1: 6, GW1: '100' })
  await proc.idle()
  assert.equal(calls, 3)
  assert.deepEqual(statuses.at(-1), ['kapur', 'Gagal'])
})

test('kapur and semen are independent', async () => {
  const { proc, sent } = setup()
  await proc.onMessage({ BC1: 1, GW1: '10', BC2: 1, GW2: '20' })
  await proc.onMessage({ BC1: 2, GW1: '11', BC2: 2, GW2: '21' })
  await proc.idle()
  assert.equal(sent.length, 2)
  const byProduct = Object.fromEntries(sent.map((p) => [p.product_nrm, p]))
  assert.equal(byProduct[KAPUR].premix_temp_detail_id, 'D1')
  assert.equal(byProduct[KAPUR].qty, '11')
  assert.equal(byProduct[SEMEN].premix_temp_detail_id, 'D2')
  assert.equal(byProduct[SEMEN].qty, '21')
})

test('ignores bad input', async () => {
  const { proc, sent } = setup()
  await proc.onMessage(null)
  await proc.onMessage({})
  await proc.onMessage({ BC1: 'abc', GW1: 'x' })
  await proc.idle()
  assert.equal(sent.length, 0)
})

test('ambiguous failure (timeout/5xx) is NOT retried: ERP may have committed', async () => {
  let calls = 0
  const { proc, statuses } = setup({ send: async () => { calls++; throw new Error('ERP 500') } })
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.onMessage({ BC1: 6, GW1: '100' })
  await proc.idle()
  assert.equal(calls, 1)
  assert.deepEqual(statuses.at(-1), ['kapur', 'Gagal'])
})

test('weight 0 or garbage during settle does not overwrite last good weight', async () => {
  let open
  const gate = new Promise((r) => { open = r })
  const { proc, sent } = setup({ gate })
  await proc.onMessage({ BC1: 5, GW1: '100' })
  await proc.onMessage({ BC1: 6, GW1: '120' })
  await proc.onMessage({ BC1: 6, GW1: '0.00' })
  await proc.onMessage({ BC1: 6, GW1: 'ERR' })
  open()
  await proc.idle()
  assert.equal(sent[0].qty, '120')
})
