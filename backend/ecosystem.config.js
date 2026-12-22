// pm2 start ecosystem.config.js  (atau: pm2 startOrReload ecosystem.config.js)
// instances: 1 wajib. Koneksi WS timbangan & state cycle hidup di memori proses; cluster bikin dobel transaksi ERP.
module.exports = {
  apps: [
    {
      name: 'premix-backend',
      script: 'src/index.js',
      cwd: __dirname, // env.js baca .env dari cwd
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '300M',
      time: true
    }
  ]
}
