// Timbangan palsu untuk tes lokal. Usage: node scripts/fake-scale.js [port=8765]
// Tekan Enter = 1 cycle Kapur (BC1+1, berat 123.4). Ketik "s" + Enter = 1 cycle Semen.
const { WebSocketServer } = require('ws')

const wss = new WebSocketServer({ port: Number(process.argv[2] || 8765) })
const state = { GW1: '0.00', GW2: '0.00', BC1: 100, BC2: 200 }
const broadcast = () => wss.clients.forEach((c) => c.readyState === 1 && c.send(JSON.stringify(state)))

setInterval(broadcast, 500)
process.stdin.on('data', (d) => {
  if (d.toString().trim() === 's') { state.BC2++; state.GW2 = '55.5' } else { state.BC1++; state.GW1 = '123.4' }
  broadcast()
})
console.log(`[fake-scale] ws://localhost:${wss.address().port}`)
