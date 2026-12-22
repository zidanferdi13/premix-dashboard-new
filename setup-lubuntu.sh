#!/usr/bin/env bash
# Setup Lubuntu: Node 22, cups-client, pm2, build FE, start BE di pm2.
# Jalankan dari root repo:  bash setup-lubuntu.sh
# Opsional IP lain untuk browser:  BACKEND_IP=192.168.x.x bash setup-lubuntu.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
BE="$ROOT/backend"
FE="$ROOT/frontend"

[ -f "$BE/.env" ] || { echo "ERROR: $BE/.env belum ada. Copy dari Windows dulu (gitignored)."; exit 1; }

# 1. Node >= 22 (Vite 8 butuh ^20.19 || >=22.12)
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

# 2. cups-client: perintah `lp` untuk printer POS104 (PRINTER_MODE=cups)
sudo apt-get install -y cups-client

# 3. pm2
command -v pm2 >/dev/null || sudo npm install -g pm2

# 4. Backend deps (prebuilt serialport linux-x64 sudah ada, tidak perlu build tools)
(cd "$BE" && npm ci --omit=dev)

# 5. Frontend: env Vite di-bake saat build. Browser harus pakai IP mesin ini, bukan localhost.
PORT="$(grep -E '^PORT=' "$BE/.env" | tail -1 | cut -d= -f2 | tr -d '\r ')"
PORT="${PORT:-3001}"
IP="${BACKEND_IP:-$(hostname -I | awk '{print $1}')}"
if [ ! -f "$FE/.env" ]; then
  printf 'VITE_API_LOCAL_URL=http://%s:%s\nVITE_API_PRINT_URL=http://%s:%s/print\n' "$IP" "$PORT" "$IP" "$PORT" > "$FE/.env"
fi
(cd "$FE" && npm ci && npm run build)

# 6. Backend di pm2, auto-start saat boot
(cd "$BE" && pm2 startOrReload ecosystem.config.js && pm2 save)
sudo env PATH="$PATH" pm2 startup systemd -u "${USER:-$(id -un)}" --hp "$HOME"

# 7. Cek printer
lpstat -p POS104 >/dev/null 2>&1 || echo "WARN: queue POS104 belum ada. Cari URI: lpinfo -v  lalu: sudo lpadmin -p POS104 -E -v <usb-uri> -m raw"

echo "OK. FE build: $FE/dist (serve pakai nginx). BE: pm2 status"
