const VARIANTS = ['kapur', 'semen']

async function setActiveMoController(req, res, { scaleStore }) {
  const { mo_number, t_mo_id, items } = req.body ?? {}
  if (!t_mo_id || typeof t_mo_id !== 'string') {
    return res.status(400).json({ ok: false, message: 't_mo_id wajib string' })
  }
  if (!Array.isArray(items)) {
    return res.status(400).json({ ok: false, message: 'items wajib array' })
  }
  if (items.some((it) => !VARIANTS.includes(it?.variant))) {
    return res.status(400).json({ ok: false, message: `variant harus salah satu dari ${VARIANTS.join(', ')}` })
  }
  if (items.some((it) => !it.product_nrm || it.premix_temp_detail_id == null || it.premix_temp_detail_id === '')) {
    return res.status(400).json({ ok: false, message: 'tiap item wajib punya product_nrm dan premix_temp_detail_id' })
  }
  await scaleStore.setActiveMo({ mo_number, t_mo_id, items })
  return res.status(200).json({ ok: true })
}

async function clearActiveMoController(req, res, { scaleStore }) {
  await scaleStore.clearActiveMo()
  return res.status(200).json({ ok: true })
}

async function scaleStateController(req, res, { scaleStream }) {
  return res.status(200).json({ ok: true, data: scaleStream.snapshot() })
}

function scaleStreamController(req, res, { scaleStream }) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  })
  const send = (snap) => res.write(`data: ${JSON.stringify(snap)}\n\n`)
  send(scaleStream.snapshot())
  const unsub = scaleStream.subscribe(send)
  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000)
  req.on('close', () => { unsub(); clearInterval(heartbeat); res.end() })
}

module.exports = {
  setActiveMoController,
  clearActiveMoController,
  scaleStateController,
  scaleStreamController
}
