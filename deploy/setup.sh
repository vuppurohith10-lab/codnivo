#!/usr/bin/env bash
set -euo pipefail

# One-command production setup for Codnivo on Ubuntu 24.04 (AMD64 or ARM64).
# Run as your normal user (e.g., `ubuntu`) with sudo access from inside the repo:
#   bash deploy/setup.sh

if [ "${EUID:-$(id -u)}" -eq 0 ]; then
  echo "Run this script as your normal user (e.g. ubuntu), not root."
  exit 1
fi

APP_USER="$(id -un)"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_DIR="/var/lib/codnivo"
ENV_FILE="$APP_DIR/.env"
SERVICE_DST="/etc/systemd/system/codnivo.service"
CADDY_DST="/etc/caddy/Caddyfile"

echo "==> Setting up Codnivo in $APP_DIR for user $APP_USER"

# 1. Install base packages and Caddy
sudo apt-get update -y
sudo apt-get install -y curl git ca-certificates gnupg caddy

# 2. Ensure Node.js 22.23+ is installed
need_node_install=1
if command -v node >/dev/null 2>&1; then
  if node -e 'const [maj,min]=process.versions.node.split(".").map(Number); process.exit(maj>22 || (maj===22 && min>=23) ? 0 : 1)'; then
    need_node_install=0
  fi
fi

if [ "$need_node_install" -eq 1 ]; then
  echo "==> Installing Node.js 22.x from NodeSource"
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

node -e 'const [maj,min]=process.versions.node.split(".").map(Number); if (!(maj>22 || (maj===22 && min>=23))) { console.error("Node 22.23+ required, found", process.versions.node); process.exit(1); } console.log("==> Node version OK:", process.versions.node);'
NODE_BIN="$(command -v node)"

# 3. Add 2 GB swap on small VMs (< 1.8 GB RAM) to prevent OOM during build/scrypt
TOTAL_MEM_MB="$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)"
if [ "$TOTAL_MEM_MB" -lt 1800 ] && [ ! -f /swapfile ]; then
  echo "==> RAM is ${TOTAL_MEM_MB} MB; adding 2 GB swapfile"
  sudo fallocate -l 2G /swapfile || sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  if ! grep -q '^/swapfile ' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  fi
fi

# 4. Install dependencies and build frontend
cd "$APP_DIR"
echo "==> Running npm ci"
npm ci
echo "==> Running npm run build"
npm run build

# 5. Prepare persistent SQLite directory and .env (never overwrite existing)
sudo mkdir -p "$DB_DIR"
sudo chown "$APP_USER":"$APP_USER" "$DB_DIR"
chmod 700 "$DB_DIR"

if [ ! -f "$ENV_FILE" ]; then
  cat > "$ENV_FILE" <<EOF
PORT=3000
NODE_ENV=production
DB_PATH=$DB_DIR/codnivo.sqlite
DEV_OTP=false
OFFLINE_TUTOR=true
MAX_SCRYPT=2
GOOGLE_CLIENT_ID=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
EOF
  chmod 600 "$ENV_FILE"
  echo "==> Created $ENV_FILE (edit it later if you enable Google Sign-In or SMTP)"
else
  chmod 600 "$ENV_FILE"
  echo "==> Keeping existing $ENV_FILE"
fi

# 6. Install and start systemd service
sudo tee "$SERVICE_DST" >/dev/null <<EOF
[Unit]
Description=Codnivo Web Server
After=network.target

[Service]
Type=simple
User=$APP_USER
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
ExecStart=$NODE_BIN --env-file-if-exists=.env server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=$DB_DIR
UMask=0077
MemoryMax=768M

[Install]
WantedBy=multi-user.target
EOF

sudo tee /etc/systemd/system/codnivo-backup.service >/dev/null <<EOF
[Unit]
Description=Back up Codnivo SQLite

[Service]
Type=oneshot
User=$APP_USER
WorkingDirectory=$APP_DIR
ExecStart=$NODE_BIN --env-file-if-exists=.env scripts/backup.mjs
UMask=0077
ProtectSystem=strict
ReadWritePaths=$DB_DIR
NoNewPrivileges=true
PrivateTmp=true
EOF
sudo install -m 644 deploy/codnivo-backup.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now codnivo-backup.timer
sudo systemctl enable --now codnivo
sudo systemctl restart codnivo

# 7. Configure Caddy for codnivo.in HTTPS
sudo cp "$APP_DIR/deploy/Caddyfile" "$CADDY_DST"
sudo caddy validate --config "$CADDY_DST"
sudo systemctl enable caddy
sudo systemctl reload caddy || sudo systemctl restart caddy

# 8. Open local firewall for HTTP/HTTPS (handles both UFW and Oracle iptables)
if command -v ufw >/dev/null 2>&1 && sudo ufw status | grep -q 'Status: active'; then
  sudo ufw allow 80/tcp
  sudo ufw allow 443/tcp
fi

if command -v iptables >/dev/null 2>&1; then
  for port in 80 443; do
    if ! sudo iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null; then
      sudo iptables -I INPUT 1 -p tcp --dport "$port" -j ACCEPT
    fi
  done
  if command -v netfilter-persistent >/dev/null 2>&1; then
    sudo netfilter-persistent save
  fi
fi

# 9. Smoke check local server and raw .gz clang asset header
sleep 2
echo "==> Checking local API..."
curl -fsS http://127.0.0.1:3000/api/me && echo ""
echo "==> Checking /clang/bin/clang.wasm.gz headers (must NOT have Content-Encoding: gzip)..."
curl -fsSI http://127.0.0.1:3000/clang/bin/clang.wasm.gz | tr -d '\r' | grep -iE '^(HTTP/|content-type:|content-length:|content-encoding:)' || true

echo ""
echo "==> Done! Once GoDaddy DNS and Oracle Security List (ports 80 & 443) are set,"
echo "    Caddy will automatically issue HTTPS for https://codnivo.in"
