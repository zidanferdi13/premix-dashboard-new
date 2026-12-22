// Persistensi state timbangan (tabel scale_state, 1 baris per variant).
// pool opsional (default pool app) supaya bisa dites tanpa DB; require-nya lazy karena db.js langsung connect.
const defaultPool = () => require('../config/db')

const CLEAR_MO = `UPDATE scale_state
                     SET t_mo_id = NULL, mo_number = NULL, product_nrm = NULL, premix_temp_detail_id = NULL`

async function getState(variant, pool = defaultPool()) {
  const [[row]] = await pool.execute(
    `SELECT last_cycle, t_mo_id, mo_number, product_nrm, premix_temp_detail_id
       FROM scale_state WHERE variant = ?`,
    [variant]
  )
  if (!row) return { last_cycle: null, activeMo: null }
  return {
    last_cycle: row.last_cycle === null ? null : Number(row.last_cycle),
    activeMo: row.t_mo_id
      ? {
          t_mo_id: row.t_mo_id,
          mo_number: row.mo_number,
          product_nrm: row.product_nrm,
          premix_temp_detail_id: row.premix_temp_detail_id
        }
      : null
  }
}

async function setBaseline(variant, cycle, pool = defaultPool()) {
  await pool.execute('UPDATE scale_state SET last_cycle = ? WHERE variant = ?', [cycle, variant])
}

async function claimCycle(variant, cycle, pool = defaultPool()) {
  const [result] = await pool.execute(
    'UPDATE scale_state SET last_cycle = ? WHERE variant = ? AND (last_cycle IS NULL OR last_cycle < ?)',
    [cycle, variant, cycle]
  )
  return result.affectedRows === 1
}

async function setActiveMo({ mo_number, t_mo_id, items }, pool = defaultPool()) {
  // Set dulu, baru clear sisanya: tidak ada jeda tanpa MO saat frontend re-sync MO yang sama.
  // ponytail: tanpa transaksi; cukup karena tiap statement atomik per baris.
  for (const it of items) {
    await pool.execute(
      `UPDATE scale_state SET t_mo_id = ?, mo_number = ?, product_nrm = ?, premix_temp_detail_id = ?
        WHERE variant = ?`,
      [t_mo_id, mo_number ?? null, it.product_nrm, it.premix_temp_detail_id, it.variant]
    )
  }
  if (!items.length) return pool.execute(CLEAR_MO)
  const variants = items.map((it) => it.variant)
  await pool.execute(`${CLEAR_MO} WHERE variant NOT IN (${variants.map(() => '?').join(',')})`, variants)
}

async function clearActiveMo(pool = defaultPool()) {
  await pool.execute(CLEAR_MO)
}

module.exports = { getState, setBaseline, claimCycle, setActiveMo, clearActiveMo }
