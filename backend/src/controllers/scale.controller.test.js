const test = require('node:test')
const assert = require('node:assert/strict')
const express = require('express')
const request = require('supertest')

// routes -> transaction.service -> config/db langsung connect ke MySQL; stub supaya test tidak butuh DB
const dbPath = require.resolve('../config/db')
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: {} }

const { registerRoutes } = require('../routes')

function fakeStore() {
  return {
    calls: [],
    async setActiveMo(x) { this.calls.push(['setActiveMo', x]) },
    async clearActiveMo() { this.calls.push(['clearActiveMo']) }
  }
}

function fakeStream() {
  return { snapshot: () => ({ GW1: '10', status: { kapur: 'Selesai' } }) }
}

function app(deps) {
  const a = express()
  a.use(express.json())
  registerRoutes(a, {}, deps)
  return a
}

test('POST /scale/active-mo calls setActiveMo', async () => {
  const store = fakeStore()
  const res = await request(app({ scaleStore: store, scaleStream: fakeStream() }))
    .post('/scale/active-mo')
    .send({ mo_number: 'MO1', t_mo_id: 'M1', items: [{ variant: 'kapur', product_nrm: 'P', premix_temp_detail_id: 'D1' }] })
  assert.equal(res.status, 200)
  assert.equal(res.body.ok, true)
  assert.deepEqual(store.calls, [['setActiveMo', { mo_number: 'MO1', t_mo_id: 'M1', items: [{ variant: 'kapur', product_nrm: 'P', premix_temp_detail_id: 'D1' }] }]])
})

test('POST /scale/active-mo 400 on missing t_mo_id', async () => {
  const store = fakeStore()
  const res = await request(app({ scaleStore: store, scaleStream: fakeStream() })).post('/scale/active-mo').send({ items: [] })
  assert.equal(res.status, 400)
  assert.equal(store.calls.length, 0)
})

test('POST /scale/active-mo 400 on bad variant', async () => {
  const store = fakeStore()
  const res = await request(app({ scaleStore: store, scaleStream: fakeStream() }))
    .post('/scale/active-mo')
    .send({ mo_number: 'MO1', t_mo_id: 'M1', items: [{ variant: 'aditif', product_nrm: 'P', premix_temp_detail_id: 'D1' }] })
  assert.equal(res.status, 400)
  assert.equal(store.calls.length, 0)
})

test('POST /scale/active-mo 400 on item missing premix_temp_detail_id or product_nrm', async () => {
  const store = fakeStore()
  const a = app({ scaleStore: store, scaleStream: fakeStream() })
  for (const bad of [{ variant: 'kapur', product_nrm: 'P' }, { variant: 'kapur', premix_temp_detail_id: 'D1' }]) {
    const res = await request(a).post('/scale/active-mo').send({ t_mo_id: 'M1', items: [bad] })
    assert.equal(res.status, 400)
  }
  assert.equal(store.calls.length, 0)
})

test('POST /scale/active-mo 400 on non-array items', async () => {
  const store = fakeStore()
  const res = await request(app({ scaleStore: store, scaleStream: fakeStream() })).post('/scale/active-mo').send({ mo_number: 'MO1', t_mo_id: 'M1', items: 'x' })
  assert.equal(res.status, 400)
})

test('DELETE /scale/active-mo calls clearActiveMo', async () => {
  const store = fakeStore()
  const res = await request(app({ scaleStore: store, scaleStream: fakeStream() })).delete('/scale/active-mo')
  assert.equal(res.status, 200)
  assert.deepEqual(store.calls, [['clearActiveMo']])
})

test('GET /scale/state returns snapshot', async () => {
  const res = await request(app({ scaleStore: fakeStore(), scaleStream: fakeStream() })).get('/scale/state')
  assert.equal(res.status, 200)
  assert.equal(res.body.data.GW1, '10')
})

test('GET /scale/stream sends snapshot then pushed updates, unsubscribes on close', async () => {
  const subs = new Set()
  const stream = {
    snapshot: () => ({ GW1: '10' }),
    subscribe: (fn) => { subs.add(fn); return () => subs.delete(fn) }
  }
  const server = app({ scaleStore: fakeStore(), scaleStream: stream }).listen(0)
  try {
    const ctrl = new AbortController()
    const res = await fetch(`http://127.0.0.1:${server.address().port}/scale/stream`, { signal: ctrl.signal })
    assert.equal(res.headers.get('content-type'), 'text/event-stream')
    const reader = res.body.getReader()
    const dec = new TextDecoder()
    assert.equal(dec.decode((await reader.read()).value), 'data: {"GW1":"10"}\n\n')
    subs.forEach((fn) => fn({ GW1: '11' }))
    assert.equal(dec.decode((await reader.read()).value), 'data: {"GW1":"11"}\n\n')
    ctrl.abort()
    await new Promise((r) => setTimeout(r, 50))
    assert.equal(subs.size, 0)
  } finally {
    server.close()
    server.closeAllConnections?.()
  }
})
