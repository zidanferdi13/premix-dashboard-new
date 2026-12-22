const test = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')

const { createScaleStream } = require('./scaleStream.service')

function fakeWS() {
  const instances = []
  class FakeWS extends EventEmitter {
    constructor(url) {
      super()
      this.url = url
      this.sent = []
      instances.push(this)
      queueMicrotask(() => this.emit('open'))
    }
    send(data) { this.sent.push(data) }
    close() { this.closed = true; this.emit('close') }
  }
  FakeWS.instances = instances
  return FakeWS
}

function makeProcessor() {
  const msgs = []
  return {
    msgs,
    onMessage: async (m) => { msgs.push(m) }
  }
}

test('forwards valid messages to processor and updates snapshot', async () => {
  const WS = fakeWS()
  const processor = makeProcessor()
  const stream = createScaleStream({ url: 'ws://x', WebSocketImpl: WS, processor, reconnectMs: 5 })
  stream.start()
  await new Promise((r) => setImmediate(r))
  WS.instances[0].emit('message', Buffer.from(JSON.stringify({ GW1: '10', BC1: 3 })))
  await new Promise((r) => setImmediate(r))
  assert.deepEqual(processor.msgs, [{ GW1: '10', BC1: 3 }])
  assert.equal(stream.snapshot().GW1, '10')
  assert.equal(stream.snapshot().connected, true)
  stream.stop()
})

test('ignores malformed JSON', async () => {
  const WS = fakeWS()
  const processor = makeProcessor()
  const stream = createScaleStream({ url: 'ws://x', WebSocketImpl: WS, processor, reconnectMs: 5 })
  stream.start()
  await new Promise((r) => setImmediate(r))
  WS.instances[0].emit('message', Buffer.from('not json'))
  await new Promise((r) => setImmediate(r))
  assert.equal(processor.msgs.length, 0)
  stream.stop()
})

test('reconnects after close and stop() prevents reconnect', async () => {
  const WS = fakeWS()
  const stream = createScaleStream({ url: 'ws://x', WebSocketImpl: WS, processor: makeProcessor(), reconnectMs: 10 })
  stream.start()
  await new Promise((r) => setImmediate(r))
  WS.instances[0].close()
  await new Promise((r) => setTimeout(r, 30))
  assert.equal(WS.instances.length, 2)
  stream.stop()
  WS.instances[1].close()
  await new Promise((r) => setTimeout(r, 30))
  assert.equal(WS.instances.length, 2)
})

test('snapshot fields default and status starts empty', async () => {
  const WS = fakeWS()
  const stream = createScaleStream({ url: 'ws://x', WebSocketImpl: WS, processor: makeProcessor(), reconnectMs: 5 })
  stream.start()
  await new Promise((r) => setImmediate(r))
  assert.deepEqual(stream.snapshot(), { GW1: undefined, GW2: undefined, BC1: undefined, BC2: undefined, status: {}, connected: true })
  stream.stop()
})

test('setStatus updates snapshot and notifies subscribers', async () => {
  const WS = fakeWS()
  const stream = createScaleStream({ url: 'ws://x', WebSocketImpl: WS, processor: makeProcessor(), reconnectMs: 5 })
  stream.start()
  await new Promise((r) => setImmediate(r))
  const seen = []
  const unsub = stream.subscribe((s) => seen.push(s))
  stream.setStatus('kapur', 'Selesai')
  unsub()
  stream.setStatus('kapur', 'Gagal')
  assert.equal(stream.snapshot().status.kapur, 'Gagal')
  assert.deepEqual(seen.map((s) => s.status.kapur), ['Selesai'])
  stream.stop()
})
