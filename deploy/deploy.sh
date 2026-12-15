#!/usr/bin/env bash
# Update the live site to the latest code on main. Run as root:
#   bash /var/www/assetindex/deploy/deploy.sh
# Safe to run again: it only adds new database tables/columns (migrate),
# never wipes data. Take a backup first if a release says so.
set -euo pipefail
APP_DIR=/var/www/assetindex
cd "$APP_DIR"
# www-data has no writable home, so give npm and composer their own cache folders.
as_web() { sudo -u www-data HOME=/var/cache/assetindex npm_config_cache=/var/cache/assetindex/npm COMPOSER_HOME=/var/cache/assetindex/composer "$@"; }

if [ "${1:-}" != "--first" ]; then
  echo "==> Backup database before updating"
  mkdir -p /var/backups/assetindex
  sudo -u postgres pg_dump assetindex | gzip > "/var/backups/assetindex/db-$(date +%F-%H%M).sql.gz"
  ls -1t /var/backups/assetindex/db-*.sql.gz | tail -n +15 | xargs -r rm --
  echo "==> Get latest code"
  as_web git pull --ff-only origin main
fi

echo "==> API (Laravel)"
cd "$APP_DIR/apps/api"
as_web composer install --no-dev --optimize-autoloader --no-interaction
[ "${1:-}" = "--first" ] && as_web php artisan key:generate --force
as_web php artisan migrate --force
as_web php artisan db:seed --class=RolesAndPermissionsSeeder --force   # safe to repeat
as_web php artisan db:seed --class=SmsSeeder --force                 # safe to repeat
as_web php artisan storage:link || true
as_web php artisan config:cache
as_web php artisan route:cache

echo "==> Website (Next.js)"
cd "$APP_DIR/apps/web"
as_web npm ci
as_web npm run build

echo "==> Restart"
systemctl restart php8.3-fpm
systemctl restart assetindex-web assetindex-queue 2>/dev/null || true
echo "Deploy finished."
