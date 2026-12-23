const pool = require('../config/db')

async function insertTransaction(payload) {
  const items = Array.isArray(payload) ? payload : [payload]
  const conn = await pool.getConnection()

  try {
    await conn.beginTransaction()

    const inserted = []
    for (const item of items) {
      // Sequence dihitung di BE (per MO + produk), nilai dari client diabaikan.
      // Kecuali lot aditif (ada nomor_lot): sequence = nomor baris yang diisi operator, boleh tidak berurutan.
      // ponytail: aman karena Kapur & Semen beda produk; kalau 2 request produk sama bisa bersamaan, tambah FOR UPDATE / unique index (t_mo_id, product_nrm, sequence).
      let next = item.nomor_lot ? Number(item.sequence) : 0
      if (!(Number.isInteger(next) && next > 0)) {
        const [[row]] = await conn.execute(
          `SELECT COALESCE(MAX(sequence), 0) + 1 AS next
             FROM premix_temp_detail_transaction
            WHERE t_mo_id = ? AND product_nrm = ? AND isactive = 1`,
          [item.t_mo_id, item.product_nrm]
        )
        next = row.next
      }
      const [result] = await conn.execute(
        `INSERT INTO premix_temp_detail_transaction
              (transaction_id, premix_temp_detail_id, t_mo_id, product_nrm, qty, sequence, nomor_lot, createdate, isactive)
            VALUES (UUID(), ?, ?, ?, ?, ?, ?, NOW(), 1)`,
        [item.premix_temp_detail_id, item.t_mo_id, item.product_nrm, item.qty, next, item.nomor_lot ?? null]
      )
      inserted.push({ insertId: result.insertId, ...item, sequence: next })
    }
    await conn.commit()
    return inserted
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}

async function getTransactions() {
  // ── Tulis query SELECT kamu di sini ────────────────────────────
  // Contoh:
  // const [rows] = await pool.execute(
  //   `SELECT * FROM t_transaction_plant ORDER BY created_at DESC`
  // )
  // return rows
  // ─────────────────────────────────────────────────────────────

  return [] // placeholder
}

module.exports = {
  insertTransaction,
  getTransactions
}

