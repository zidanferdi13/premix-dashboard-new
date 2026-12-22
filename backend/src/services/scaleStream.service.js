// Koneksi ke WebSocket timbangan + reconnect + snapshot untuk SSE.
const VARIANTS = { kapur: ['GW1', 'BC1'], semen: ['GW2', 'BC2'] }

function createScaleStream({ url, WebSocketImpl = require('ws'), processor, reconnectMs = 3000, log = console.log }) {
  let ws = null
  let stopped = false
  let reconnectTimer = null
  let connected = false
  const snapshot = { GW1: undefined, GW2: undefined, BC1: undefined, BC2: undefined, status: {} }
  const subscribers = new Set()

  function notify() {
    const copy = { ...snapshot, status: { ...snapshot.status } }
    for (const fn of subscribers) {
      try { fn(copy) } catch (err) { log('[SCALE_STREAM] subscriber error:', err.message) }
    }
  }

  function connect() {
    if (stopped) return
    ws = new WebSocketImpl(url)
    ws.on('open', () => { connected = true; log('[SCALE_STREAM] connected', url); notify() })
    ws.on('message', (data) => {
      let msg
      try { msg = JSON.parse(data.toString()) } catch { return }
      if (!msg || typeof msg !== 'object') return
      for (const [w, c] of Object.values(VARIANTS)) {
        if (msg[w] !== undefined) snapshot[w] = msg[w]
        if (msg[c] !== undefined) snapshot[c] = msg[c]
      }
      Promise.resolve(processor.onMessage(msg)).catch((err) => log('[SCALE_STREAM] processor error:', err.message))
      notify()
    })
    ws.on('close', () => {
      connected = false
      notify()
      if (!stopped) {
        reconnectTimer = setTimeout(() => { log('[SCALE_STREAM] reconnect...'); connect() }, reconnectMs)
      }
    })
    ws.on('error', () => ws.close())
  }

  return {
    start() { stopped = false; connect() },
    stop() {
      stopped = true
      clearTimeout(reconnectTimer)
      ws?.close()
    },
    snapshot() { return { ...snapshot, status: { ...snapshot.status }, connected } },
    subscribe(fn) {
      subscribers.add(fn)
      return () => subscribers.delete(fn)
    },
    setStatus(variant, status) {
      snapshot.status = { ...snapshot.status, [variant]: status }
      notify()
    }
  }
}

module.exports = { createScaleStream }
