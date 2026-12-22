// Usage: npm run db:migrate
// Runs migrations/*.sql in filename order; applied files tracked in schema_migrations.
// ponytail: forward-only, no rollback; add down-migrations if ever needed.
const fs = require('fs')
const path = require('path')
const mysql = require('mysql2/promise')
const config = require('../src/config/env')

const dir = path.resolve(__dirname, '..', 'migrations')

async function main() {
  const conn = await mysql.createConnection({ ...config.db, multipleStatements: true })
  try {
    await conn.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name VARCHAR(255) NOT NULL PRIMARY KEY,
         applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
       ) ENGINE=InnoDB`
    )
    const [rows] = await conn.query('SELECT name FROM schema_migrations')
    const done = new Set(rows.map((r) => r.name))

    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
    let count = 0
    for (const file of files) {
      if (done.has(file)) continue
      console.log(`[MIGRATE] applying ${file}`)
      // DDL auto-commits in MariaDB, so a failure stops here and the file is not recorded.
      await conn.query(fs.readFileSync(path.join(dir, file), 'utf-8'))
      await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [file])
      count++
    }
    console.log(count ? `[MIGRATE] done, ${count} applied` : '[MIGRATE] up to date')
  } finally {
    await conn.end()
  }
}

main().catch((err) => {
  console.error('[MIGRATE] failed:', err.message)
  process.exit(1)
})
