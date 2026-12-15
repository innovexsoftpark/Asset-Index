#!/usr/bin/env bash
# One-time setup of a fresh Ubuntu 24.04 VPS for Asset Index.
# Run as root:  bash setup-server.sh yourdomain.com you@example.com
# It installs nginx, PHP 8.3, PostgreSQL 16, Node 22, then clones the site,
# creates the database, writes the .env files, builds everything and starts it.
# It never prints the database password; it is saved only in apps/api/.env.
set -euo pipefail

DOMAIN="${1:?Usage: bash setup-server.sh yourdomain.com you@example.com}"
EMAIL="${2:?Give an email for the free SSL certificate notices}"
APP_DIR=/var/www/assetindex
REPO=https://github.com/innovexsoftpark/propertybd.com.git

echo "==> 1/8 System packages"
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y
DEBIAN_FRONTEND=noninteractive apt-get install -y \
  nginx git unzip curl ufw cron certbot python3-certbot-nginx \
  postgresql postgresql-contrib \
  php8.3-fpm php8.3-cli php8.3-pgsql php8.3-mbstring php8.3-xml php8.3-curl \
  php8.3-zip php8.3-gd php8.3-intl php8.3-bcmath composer

echo "==> 2/8 Node.js 22"
if ! command -v node >/dev/null || ! node -v | grep -q '^v22'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

echo "==> 3/8 Firewall (SSH, HTTP, HTTPS only)"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "==> 4/8 Code"
if [ ! -d "$APP_DIR/.git" ]; then
  git clone "$REPO" "$APP_DIR"
fi
chown -R www-data:www-data "$APP_DIR"
mkdir -p /var/cache/assetindex/{npm,composer}
chown -R www-data:www-data /var/cache/assetindex

echo "==> 5/8 Database"
DB_PASS=$(openssl rand -hex 24)
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='assetindex'" | grep -q 1; then
  sudo -u postgres psql -c "CREATE ROLE assetindex LOGIN PASSWORD '$DB_PASS';"
  sudo -u postgres psql -c "CREATE DATABASE assetindex OWNER assetindex;"
  NEW_DB=1
else
  NEW_DB=0
fi

echo "==> 6/8 Settings (.env files)"
API_ENV="$APP_DIR/apps/api/.env"
if [ ! -f "$API_ENV" ]; then
  [ "$NEW_DB" = 1 ] || { echo "Database exists but apps/api/.env is missing. Fix by hand."; exit 1; }
  cp "$APP_DIR/apps/api/.env.example" "$API_ENV"
  sed -i \
    -e "s|^APP_ENV=.*|APP_ENV=production|" \
    -e "s|^APP_DEBUG=.*|APP_DEBUG=false|" \
    -e "s|^APP_URL=.*|APP_URL=https://api.$DOMAIN|" \
    -e "s|^LOG_LEVEL=.*|LOG_LEVEL=warning|" \
    -e "s|^DB_CONNECTION=.*|DB_CONNECTION=pgsql|" \
    -e "s|^#\? *DB_HOST=.*|DB_HOST=127.0.0.1|" \
    -e "s|^#\? *DB_PORT=.*|DB_PORT=5432|" \
    -e "s|^#\? *DB_DATABASE=.*|DB_DATABASE=assetindex|" \
    -e "s|^#\? *DB_USERNAME=.*|DB_USERNAME=assetindex|" \
    -e "s|^#\? *DB_PASSWORD=.*|DB_PASSWORD=$DB_PASS|" \
    -e "s|^QUEUE_CONNECTION=.*|QUEUE_CONNECTION=database|" \
    "$API_ENV"
  chown www-data:www-data "$API_ENV"; chmod 640 "$API_ENV"
fi
WEB_ENV="$APP_DIR/apps/web/.env.production.local"
if [ ! -f "$WEB_ENV" ]; then
  cat > "$WEB_ENV" <<ENV
NEXT_PUBLIC_API_URL=https://api.$DOMAIN/api/v1
NEXT_PUBLIC_SITE_URL=https://$DOMAIN
ENV
  chown www-data:www-data "$WEB_ENV"
fi

echo "==> 7/8 Web server, background worker, scheduler"
sed "s/example\.com/$DOMAIN/g" "$APP_DIR/deploy/nginx/assetindex.conf" > /etc/nginx/sites-available/assetindex
ln -sf /etc/nginx/sites-available/assetindex /etc/nginx/sites-enabled/assetindex
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
cp "$APP_DIR/deploy/systemd/"*.service /etc/systemd/system/
cp "$APP_DIR/deploy/cron.txt" /etc/cron.d/assetindex
systemctl daemon-reload

echo "==> 8/8 Build and start"
bash "$APP_DIR/deploy/deploy.sh" --first
sudo -u www-data php "$APP_DIR/apps/api/artisan" config:cache
systemctl enable --now assetindex-web assetindex-queue

echo
echo "Done. Next: point DNS (A records for $DOMAIN, www.$DOMAIN, api.$DOMAIN) to this server,"
echo "then run:  certbot --nginx -d $DOMAIN -d www.$DOMAIN -d api.$DOMAIN -m $EMAIL --agree-tos --redirect"
