const test = require('node:test')
const assert = require('node:assert/strict')

const store = require('./scaleState.store')

function fakePool(rowsByCall = []) {
  const calls = []
  return {
    calls,
    async execute(sql, params) {
      calls.push({ sql: sql.replace(/\s+/g, ' ').trim(), params })
      const next = rowsByCall.shift()
      return next ?? [{ affectedRows: 1 }]
    }
  }
}

test('getState maps row to last_cycle + activeMo', async () => {
  const pool = fakePool([[[{ last_cycle: '12', t_mo_id: 'M1', mo_number: 'MO1', product_nrm: 'P', premix_temp_detail_id: 'D1' }]]])
  const s = await store.getState('kapur', pool)
  assert.deepEqual(s, { last_cycle: 12, activeMo: { t_mo_id: 'M1', mo_number: 'MO1', product_nrm: 'P', premix_temp_detail_id: 'D1' } })
  assert.deepEqual(pool.calls[0].params, ['kapur'])
})

test('getState with no MO columns gives activeMo null and null last_cycle', async () => {
  const pool = fakePool([[[{ last_cycle: null, t_mo_id: null, mo_number: null, product_nrm: null, premix_temp_detail_id: null }]]])
  assert.deepEqual(await store.getState('semen', pool), { last_cycle: null, activeMo: null })
})

test('claimCycle is atomic update and returns affectedRows === 1', async () => {
  const pool = fakePool([[{ affectedRows: 1 }], [{ affectedRows: 0 }]])
  assert.equal(await store.claimCycle('kapur', 6, pool), true)
  assert.match(pool.calls[0].sql, /UPDATE scale_state SET last_cycle = \? WHERE variant = \? AND \(last_cycle IS NULL OR last_cycle < \?\)/)
  assert.deepEqual(pool.calls[0].params, [6, 'kapur', 6])
  assert.equal(await store.claimCycle('kapur', 6, pool), false)
})

test('setActiveMo sets items first, then clears the other variants (no gap without MO)', async () => {
  const pool = fakePool()
  await store.setActiveMo({
    mo_number: 'MO1', t_mo_id: 'M1',
    items: [{ variant: 'kapur', product_nrm: 'P', premix_temp_detail_id: 'D1' }]
  }, pool)
  assert.equal(pool.calls.length, 2)
  assert.deepEqual(pool.calls[0].params, ['M1', 'MO1', 'P', 'D1', 'kapur'])
  assert.match(pool.calls[1].sql, /SET t_mo_id = NULL.*WHERE variant NOT IN \(\?\)/)
  assert.deepEqual(pool.calls[1].params, ['kapur'])
})

test('setActiveMo with no items clears everything', async () => {
  const pool = fakePool()
  await store.setActiveMo({ mo_number: 'MO1', t_mo_id: 'M1', items: [] }, pool)
  assert.equal(pool.calls.length, 1)
  assert.doesNotMatch(pool.calls[0].sql, /NOT IN/)
})

test('clearActiveMo nulls MO columns but keeps last_cycle', async () => {
  const pool = fakePool()
  await store.clearActiveMo(pool)
  assert.match(pool.calls[0].sql, /SET t_mo_id = NULL/)
  assert.doesNotMatch(pool.calls[0].sql, /last_cycle/)
})
