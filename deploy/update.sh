#!/usr/bin/env bash
set -euo pipefail

# Pull latest changes, rebuild, and restart Codnivo.
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

git pull --ff-only
npm ci
npm run build
sudo systemctl restart codnivo
sudo systemctl status codnivo --no-pager -l
