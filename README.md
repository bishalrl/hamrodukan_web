# Hamro Pasal — Laravel Backend

Complete Laravel 12 backend for **Hamro Pasal**:
- **Master Loose-Item Catalog API** (eggs, dals, rice, flour, sugar, salt, oil, ghee, spices, tea, dairy, daily vegetables) with **40 pre-generated PNG images**, **English / Hindi / Nepali names**, search aliases (`anda`, `dhal`, `chawal`, `chamal`, `atta`, `pitho`, `chini`, `nun`, etc.), and unit presets.
- **Admin Web Panel** (`/admin`) for managing loose items, uploading/replacing images, CSV import/export, categories, registered shops, shop products, online orders, and a built-in **Database Manager** (table browser, CSV/JSON export, SQLite backup download).
- **Full Shop Management & Sync API** aligned 1:1 with the Flutter Drift schema (`shops`, `products`, `customers`, `sales`, `sale_items`, `ledger_entries`, `purchases`, `purchase_items`, `supplier_dues`, `expenses`, `stock_movements`, `online_orders`, `sync_logs`).
- **Public Online Storefront** (`/store/{slug}`) with cart and **WhatsApp order checkout**.

---

## Requirements

- PHP `>= 8.2` (with `pdo_sqlite`, `mbstring`, `openssl`, `fileinfo`, `tokenizer`, `xml`, `ctype`, `json`)
- Composer `>= 2.6`

> On macOS, the fastest setup is [Laravel Herd](https://herd.laravel.com) or Homebrew (`brew install php composer`).

---

### Quick Start with XAMPP MySQL (phpMyAdmin)

1. Install and start **MySQL** (and Apache if using phpMyAdmin) in XAMPP.
2. Run the helper script to create the `hamropasal` database, import all **9 categories** & **40 loose items** (with Hindi/Nepali titles & PNG image paths), copy images to `htdocs/hamropasal-media/`, and verify row counts:

```bash
bash backend/scripts/setup_xampp_mysql.sh
```

Or import [database/hamropasal_mysql.sql](file:///Users/bishalaryal/Documents/apps/hamropasal/backend/database/hamropasal_mysql.sql) directly inside phpMyAdmin (`http://localhost/phpmyadmin`).

> On Apple Silicon (`arm64`) Macs, XAMPP 8.2.4 is an Intel (`x86_64`) installer and requires Rosetta 2 (`softwareupdate --install-rosetta --agree-to-license`).

### Quick Start (SQLite — zero DB server needed)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

Then open:
- Landing & Featured Loose Items: `http://127.0.0.1:8000`
- Admin Panel: `http://127.0.0.1:8000/admin`
- Demo Online Store: `http://127.0.0.1:8000/store/hamro-demo-pasal`
- Loose Items JSON Feed: `http://127.0.0.1:8000/api/v1/loose-items`
- Full Offline Catalog Bundle: `http://127.0.0.1:8000/api/v1/catalog/bundle`

### Default Seeded Credentials

Change these in `.env` before deploying to production:

| Role | Email | Password |
| --- | --- | --- |
| Admin (Catalog & DB Manager) | `admin@hamropasal.app` | `password123` |
| Demo Shop Owner | `demo@hamropasal.app` | `demo12345` |

### Run Tests

```bash
php artisan test
```

### Switching to MySQL in Production

In `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=hamropasal
DB_USERNAME=your_user
DB_PASSWORD=your_password
APP_URL=https://api.yourdomain.com
```

Then run `php artisan migrate --seed && php artisan storage:link`.

---

## API Endpoint Reference (`/api/v1`)

### Public Loose-Item Catalog (No Auth Required)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | DB health & catalog counts |
| `GET` | `/api/v1/catalog/bundle?lang=en\|hi\|ne` | Full offline bundle: categories, units & all loose items |
| `GET` | `/api/v1/catalog/units` | Supported measurement units with translations |
| `GET` | `/api/v1/categories?lang=ne` | Active categories with item counts |
| `GET` | `/api/v1/loose-items?q=egg&category=eggs-dairy&lang=ne&featured=1&updated_since=...` | Search, filter & delta-sync loose items |
| `GET` | `/api/v1/loose-items/{id}` | Single loose item details |

### Public Online Storefront

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/store/{slug}` | Shop profile + online-visible products |
| `POST` | `/api/v1/store/{slug}/orders` | Submit order, returns `whatsapp_url` |

### Auth (Laravel Sanctum)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Create owner account + shop profile + bearer token |
| `POST` | `/api/v1/auth/login` | Login with email or phone + password |
| `GET` | `/api/v1/auth/me` | Current user & shops |
| `POST` | `/api/v1/auth/logout` | Revoke current token |
| `DELETE` | `/api/v1/account` | Delete account & all shop data (PRD privacy requirement) |

### Shop-Scoped Operations (Bearer Token Required)

Optional header `X-Shop-Id` selects a specific shop if the user owns more than one.

| Resource | Endpoints |
| --- | --- |
| Shop | `GET /shop`, `PUT /shop`, `POST /shop/toggle-pause` |
| Dashboard | `GET /dashboard?filter=today\|yesterday\|week\|month\|custom&from=&to=` |
| Products | `GET /products`, `POST /products`, `GET /products/{id}`, `PUT /products/{id}`, `DELETE /products/{id}`, `GET /products/low-stock`, `GET /products/barcode/{code}`, **`POST /products/import-loose`** |
| Sales | `GET /sales`, `POST /sales`, `GET /sales/{id}`, `POST /sales/{id}/cancel` |
| Stock & Purchases | `GET /stock-movements`, `POST /stock-movements/adjust`, `GET /purchases`, `POST /purchases` |
| Udhaar | `GET /customers`, `POST /customers`, `GET /customers/{id}`, `PUT /customers/{id}`, `POST /customers/{id}/payments`, `GET /customers/{id}/whatsapp-reminder?lang=ne` |
| Expenses & Dues | `GET /expenses`, `POST /expenses`, `DELETE /expenses/{id}`, `GET /supplier-dues`, `POST /supplier-dues`, `POST /supplier-dues/{id}/pay` |
| Orders | `GET /orders`, `PATCH /orders/{id}/status`, `POST /orders/{id}/fulfill` |
| Sync | `POST /sync/push`, `GET /sync/pull?updated_since=` |

### Admin Catalog Management API (Admin Bearer Token Required)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/v1/admin/categories` | Create category |
| `PUT/POST` | `/api/v1/admin/categories/{id}` | Update category |
| `DELETE` | `/api/v1/admin/categories/{id}` | Delete category |
| `POST` | `/api/v1/admin/loose-items` | Create loose item (supports multipart `image` upload) |
| `PUT/POST` | `/api/v1/admin/loose-items/{id}` | Update loose item |
| `POST` | `/api/v1/admin/loose-items/{id}/image` | Replace item image |
| `DELETE` | `/api/v1/admin/loose-items/{id}` | Delete (or deactivate if linked to shops) |

---

## Connecting from the Flutter App

Example URLs for development:
- Android emulator → `http://10.0.2.2:8000/api/v1`
- iOS simulator → `http://127.0.0.1:8000/api/v1`
- Physical phone on same Wi-Fi → `http://<YOUR_MAC_LAN_IP>:8000/api/v1` (run `php artisan serve --host=0.0.0.0 --port=8000`)

Replace the placeholder `OfflineAwareApiClient` in `lib/core/network/offline_aware_api_client.dart` with HTTP calls to:
1. `GET /api/v1/catalog/bundle?lang=<languageCode>` to populate the local loose-item picker with real PNG `image_url`s and multilingual names.
2. `POST /api/v1/sync/push` and `GET /api/v1/sync/pull` to flush `SyncQueue` operations when online.

> Note: Keep `image_url` from the API for catalog items (displayed with `Image.network` or cached locally), and keep `ProductImageStore` for shopkeepers' own camera photos.
# hamrodukan_web
