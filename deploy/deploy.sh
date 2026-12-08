#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/web_porto}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000/api/health}"

echo "==> [1/5] Pulling latest code in ${APP_DIR}..."
cd "${APP_DIR}"
git pull --ff-only

echo "==> [2/5] Installing & building frontend..."
cd "${APP_DIR}/frontend"
npm ci
npm run build

echo "==> [3/5] Installing backend production dependencies..."
cd "${APP_DIR}/backend"
npm ci --omit=dev

echo "==> [4/5] Reloading PM2 process..."
cd "${APP_DIR}"
if pm2 describe porto-backend >/dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save

echo "==> [5/5] Verifying backend health at ${HEALTH_URL}..."
sleep 2
curl --fail --silent --show-error "${HEALTH_URL}"
echo ""
echo "==> Deploy selesai dengan sukses!"
