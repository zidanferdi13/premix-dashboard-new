// Client ke ERP (services.ama.id). Hanya POST transaksi timbangan.
// retryable=true hanya kalau request pasti belum sampai ke ERP (koneksi gagal dibuka).
// Timeout / reset / 5xx ambigu: ERP mungkin sudah commit, jangan kirim ulang (bisa dobel).
const NOT_SENT = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH'])

async function addTransactionPlant(payload, { erpApiUrl = require('../config/env').erpApiUrl, fetchImpl = fetch } = {}) {
  let res
  try {
    res = await fetchImpl(`${erpApiUrl}/timbangan/addTransactionPlant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000)
    })
  } catch (err) {
    err.retryable = NOT_SENT.has(err.cause?.code)
    throw err
  }
  if (!res.ok) throw new Error(`ERP ${res.status}: ${await res.text().catch(() => '')}`)
}

module.exports = { addTransactionPlant }
