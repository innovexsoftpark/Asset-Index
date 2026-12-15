# Asset Index (repo: propertybd.com)

A marketplace for buying, selling and renting land, flats, houses, commercial space and cars in Bangladesh.

| Part | Folder | Stack |
| --- | --- | --- |
| Website | `apps/web` | Next.js 16, React 19, Tailwind CSS 4, TypeScript |
| API | `apps/api` | Laravel 13, PHP 8.3, Sanctum tokens |
| Database | | PostgreSQL 16 |
| Local services | `docker-compose.yml` | Postgres, Redis, Meilisearch (search, week 4), MinIO (photos, week 2) |

## Run it locally

Requirements: PHP 8.3 with `pdo_pgsql`, Composer, Node 22, Docker.

```bash
# 1. Services
docker compose up -d

# 2. API on http://localhost:8000
cd apps/api
composer install
cp .env.example .env && php artisan key:generate
php artisan migrate --seed      # locations, car makes, and sample listings in local
php artisan storage:link        # serves uploaded photos (MEDIA_DISK=public)
php artisan serve

# 3. Website on http://localhost:3000
cd ../web
npm install
cp .env.example .env.local
npm run dev
```

Demo seller account (local only): `demo.seller@propertybd.test` / `password`.

## Go live on a VPS

Step-by-step guide (Bengali): [docs/deploy-vps.md](docs/deploy-vps.md). Server files are in `deploy/`.

## API (v1)

All routes are under `/api/v1` and return JSON.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Email and password. Returns a Sanctum token. |
| POST | `/auth/logout` · GET `/auth/me` | Needs `Authorization: Bearer <token>` |
| GET | `/listings` | Filters: `vertical` (property, car), `purpose` (sale, rent), `type`, `bedrooms`, `make`, `condition`, `location` (slug, includes child areas), `q`, `min_price`, `max_price`, `sort`, `page` |
| GET | `/listings/{slug}` | Published listings only |
| POST | `/listings` | Signed in. New listings start as `pending` until moderation. |
| PUT · DELETE | `/listings/{slug}` | Owner only. An edit sends the ad back to `pending`. |
| POST | `/listings/{slug}/sold` | Owner marks a live ad as sold |
| POST · PATCH | `/listings/{slug}/media` | Owner uploads photos (`photos[]`, JPG/PNG/WebP, up to 20 per ad) or sets cover and order |
| DELETE | `/listings/{slug}/media/{id}` | Owner removes a photo |
| POST · DELETE | `/listings/{slug}/favorite` | Save or unsave an ad |
| POST | `/listings/{slug}/reports` | Report an ad (fake, sold, wrong price, duplicate, other). Sign-in optional. |
| GET | `/me/listings`, `/me/listings/{slug}` | The signed-in user's listings in every status (`?status=`) |
| GET | `/me/favorites`, `/me/inquiries` | Saved ads, and messages sent about your ads |
| GET · POST · DELETE | `/me/saved-searches` | Up to 20 saved searches |
| PATCH | `/auth/me` · PUT `/auth/password` | Profile and password |
| GET · POST | `/admin/listings`, `/admin/listings/{id}/approve`, `/admin/listings/{id}/reject` | Admin moderation queue |
| GET · PATCH | `/admin/reports`, `/admin/users` | Admin: deal with reports, change roles, suspend users |
| POST | `/listings/{slug}/inquiries` | Contact the seller. Sign-in optional. |
| GET | `/locations`, `/car-makes` | Reference data |

Photos are turned upright, shrunk to at most 2000px on the long side (never cropped) and saved as JPEG without EXIF/GPS data. They go to the disk named by `MEDIA_DISK` (`public` by default, `s3` for S3 or MinIO).

Prices are stored in whole taka. Land sizes keep the unit the seller typed (katha, decimal, bigha, sqft) plus a normalised `size_sqft`.

## Tests

```bash
cd apps/api && php artisan test     # needs the propertybd_test database
cd apps/web && npm run lint && npm run build
```

CI runs both on every pull request (`.github/workflows/ci.yml`).

## Not in this release

Paid packages, payments (bKash, SSLCommerz) and phone OTP login are planned for later releases.
