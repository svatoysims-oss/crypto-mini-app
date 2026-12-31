#!/usr/bin/env bash

set -euo pipefail

APP_DIR="/opt/continental"
REPO="https://github.com/svatoysims-oss/crypto-mini-app.git"

if [ "$(id -u)" -ne 0 ]; then
    echo "Запусти установку через sudo"
    exit 1
fi

apt-get update
apt-get install -y git curl ca-certificates sqlite3

if ! command -v node >/dev/null ||
   ! node -e "require('node:sqlite')" >/dev/null 2>&1; then
    curl -fsSL https://deb.nodesource.com/setup_22.x \
        -o /tmp/continental-node-setup.sh
    bash /tmp/continental-node-setup.sh
    apt-get install -y nodejs
fi

if ! id continental >/dev/null 2>&1; then
    useradd --system --no-create-home \
        --shell /usr/sbin/nologin continental
fi

mkdir -p "$APP_DIR"/{data,uploads,backups,logs}

if [ ! -d "$APP_DIR/app/.git" ]; then
    git clone "$REPO" "$APP_DIR/app"
else
    git -C "$APP_DIR/app" pull --ff-only
fi

cd "$APP_DIR/app"

for file in server.mjs platform.html app.js model.js style.css; do
    if [ ! -f "$file" ]; then
        echo "Отсутствует файл: $file"
        exit 1
    fi
done

if [ ! -f "$APP_DIR/.env" ]; then

    read -rsp "Токен Telegram-бота: " BOT_TOKEN
    echo
    read -rp "Telegram ID администратора: " ADMIN_ID

    if [[ ! "$BOT_TOKEN" =~ ^[0-9]+:[A-Za-z0-9_-]+$ ]] ||
       [[ ! "$ADMIN_ID" =~ ^[0-9]+$ ]]; then
        echo "Неверный токен или Telegram ID"
        exit 1
    fi

    umask 077

    cat > "$APP_DIR/.env" <<EOF
BOT_TOKEN=$BOT_TOKEN
ADMIN_ID=$ADMIN_ID
PORT=8080
DB=/opt/continental/data/continental.sqlite
EOF

fi

chown -R continental:continental \
    "$APP_DIR/data" \
    "$APP_DIR/uploads" \
    "$APP_DIR/backups" \
    "$APP_DIR/logs"

chmod 700 "$APP_DIR/data"
chmod 700 "$APP_DIR/backups"
chmod 600 "$APP_DIR/.env"

node --check server.mjs
node --check app.js
node --check model.js

cat > /etc/systemd/system/continental.service <<EOF
[Unit]
Description=CONTINENTAL Platform
After=network.target

[Service]
Type=simple
User=continental
Group=continental
WorkingDirectory=/opt/continental/app
EnvironmentFile=/opt/continental/.env
ExecStart=$(command -v node) /opt/continental/app/server.mjs
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/continental/data /opt/continental/uploads /opt/continental/logs /opt/continental/backups

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable continental
systemctl restart continental

sleep 3

curl --fail http://127.0.0.1:8080/health

echo
echo "CONTINENTAL запущен"
echo "Порт: 8080"
echo "База: $APP_DIR/data/continental.sqlite"
