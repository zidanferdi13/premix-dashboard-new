// Deteksi cycle timbangan + kirim transaksi. BC1/BC2 = counter naik terus (tidak pernah reset).
// Semantik at-most-once: last_cycle di-klaim (dipersist) SEBELUM kirim, jadi cycle tidak pernah dikirim dua kali.

const VARIANTS = {
  kapur: { cycleKey: 'BC1', weightKey: 'GW1' },
  semen: { cycleKey: 'BC2', weightKey: 'GW2' }
}
const MAX_ATTEMPTS = 3

function parseCycle(raw) {
  if (raw === undefined || raw === null || raw === '') return null
  const n = Number(raw)
  return Number.isInteger(n) ? n : null
}

function createCycleProcessor({ store, send, sleep, settleMs, onStatus, log = console.log }) {
  const vars = {}
  for (const v of Object.keys(VARIANTS)) {
    vars[v] = { last: undefined, queue: Promise.resolve(), weight: undefined }
  }
  const tasks = new Set()

  async function sendWithRetry(variant, payload) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        await send(payload)
        return true
      } catch (err) {
        log(`[CYCLE] ${variant} kirim gagal (${attempt}/${MAX_ATTEMPTS}):`, err.message)
        if (!err.retryable) return false // ambigu: ERP mungkin sudah commit, jangan kirim ulang
        if (attempt < MAX_ATTEMPTS) await sleep(500 * attempt)
      }
    }
    return false
  }

  async function runSend(variant, cycle, mo) {
    onStatus(variant, 'Processing...')
    await sleep(settleMs)
    const payload = {
      premix_temp_detail_id: mo.premix_temp_detail_id,
      t_mo_id: mo.t_mo_id,
      product_nrm: mo.product_nrm,
      qty: vars[variant].weight,
      sequence: '1'
    }
    const ok = await sendWithRetry(variant, payload)
    log(`[CYCLE] ${variant} cycle ${cycle} ${ok ? 'terkirim' : 'GAGAL'}`, payload)
    onStatus(variant, ok ? 'Selesai' : 'Gagal')
  }

  async function handle(variant, cycle, weight) {
    const s = vars[variant]

    if (s.last === undefined) {
      // Pesan pertama sejak start: hanya baseline, jangan pernah fire
      const st = await store.getState(variant)
      if (st.last_cycle !== cycle) {
        if (st.last_cycle !== null) log(`[CYCLE] ${variant} baseline ${st.last_cycle} -> ${cycle} (cycle saat backend mati dilewati)`)
        await store.setBaseline(variant, cycle)
      }
      s.last = cycle
      return
    }

    if (cycle <= s.last) return
    s.last = cycle
    if (!(await store.claimCycle(variant, cycle))) return

    if (!(parseFloat(weight) > 0)) return log(`[CYCLE] ${variant} cycle ${cycle} berat 0, dilewati`)
    const { activeMo } = await store.getState(variant)
    if (!activeMo) return log(`[CYCLE] ${variant} cycle ${cycle} tidak ada MO aktif, dilewati`)

    const task = runSend(variant, cycle, activeMo)
      .catch((err) => log(`[CYCLE] ${variant} error:`, err))
      .finally(() => tasks.delete(task))
    tasks.add(task)
  }

  async function onMessage(msg) {
    if (!msg || typeof msg !== 'object') return
    const pending = []
    for (const [variant, { cycleKey, weightKey }] of Object.entries(VARIANTS)) {
      const cycle = parseCycle(msg[cycleKey])
      if (cycle === null) continue
      const s = vars[variant]
      const weight = msg[weightKey]
      // Hanya berat positif yang jadi kandidat qty: 0 / garbage saat settle tidak menimpa berat valid terakhir
      if (parseFloat(weight) > 0) s.weight = weight
      s.queue = s.queue.then(() => handle(variant, cycle, weight)).catch((err) => log(`[CYCLE] ${variant} error:`, err))
      pending.push(s.queue)
    }
    await Promise.all(pending)
  }

  async function idle() {
    while (tasks.size) await Promise.allSettled([...tasks])
  }

  return { onMessage, idle }
}

module.exports = { createCycleProcessor, VARIANTS }
