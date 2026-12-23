const express = require('express')
const cors = require('cors')
const config = require('./config/env')
const { registerRoutes } = require('./routes')
const scaleStore = require('./services/scaleState.store')
const { createCycleProcessor } = require('./services/cycleProcessor.service')
const { createScaleStream } = require('./services/scaleStream.service')
const { addTransactionPlant, withLocalRecord } = require('./services/erpClient.service')
const { insertTransaction } = require('./services/transaction.service')

const app = express()

app.use(cors())
app.use(express.text({ type: 'text/html', limit: '1mb' }))
app.use(express.json())

// Otomasi cycle timbangan hidup di backend: tidak tergantung halaman/browser.
let scaleStream
const processor = createCycleProcessor({
  store: scaleStore,
  send: withLocalRecord(addTransactionPlant, insertTransaction),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  settleMs: config.scaleSettleMs,
  onStatus: (variant, status) => scaleStream.setStatus(variant, status)
})
scaleStream = createScaleStream({ url: config.scaleWsUrl, processor })

registerRoutes(app, config, { scaleStream, scaleStore })

app.use((req, res) => {
  return res.status(404).json({
    ok: false,
    message: 'Route not found',
    path: req.path
  })
})

app.use((error, req, res, next) => {
  console.error('[SERVER_ERROR]', error)
  return res.status(500).json({
    ok: false,
    message: 'Internal server error'
  })
})

app.listen(config.port, config.host, () => {
  console.log(`[premix-backend-express] running at http://${config.host}:${config.port}`)
  scaleStream.start()
})
