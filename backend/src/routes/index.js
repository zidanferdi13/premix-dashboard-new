const { healthController } = require('../controllers/health.controller')
const { printController } = require('../controllers/print.controller')
const {
  addTransactionPlantController,
  listTransactionPlantController
} = require('../controllers/transaction.controller')
const scale = require('../controllers/scale.controller')

// Express 4 tidak menangkap rejection async sendiri
const wrap = (fn, deps) => (req, res, next) => Promise.resolve(fn(req, res, deps)).catch(next)

function registerRoutes(app, config, deps = {}) {
  app.get('/health', (req, res) => healthController(req, res, config))

  app.get('/api', (req, res) => {
    return res.status(200).json({
      ok: true,
      message: 'Backend express aktif',
      availableRoutes: [
        '/health',
        '/api',
        '/print',
        '/timbangan/addTransactionPlant',
        '/timbangan/transactions',
        '/scale/stream',
        '/scale/state',
        '/scale/active-mo'
      ]
    })
  })

  app.post('/print', printController)
  app.post('/timbangan/addTransactionPlant', addTransactionPlantController)
  app.get('/timbangan/transactions', listTransactionPlantController)

  if (deps.scaleStream && deps.scaleStore) {
    app.get('/scale/stream', wrap(scale.scaleStreamController, deps))
    app.get('/scale/state', wrap(scale.scaleStateController, deps))
    app.post('/scale/active-mo', wrap(scale.setActiveMoController, deps))
    app.delete('/scale/active-mo', wrap(scale.clearActiveMoController, deps))
  }
}

module.exports = { registerRoutes }
