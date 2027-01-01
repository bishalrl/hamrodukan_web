# Deploying Hamro Dukan Backend (PostgreSQL + Cloudflare Tunnel)

## 1. Prerequisites on the Server

Make sure PHP 8.2+ with the PostgreSQL extension is installed:

```bash
php -v
php -m | grep -E "pdo_pgsql|pgsql|mbstring|xml|curl|zip|gd"
composer --version
```

If missing (Ubuntu/Debian example):

```bash
sudo apt update
sudo apt install -y php8.2-cli php8.2-pgsql php8.2-mbstring php8.2-xml php8.2-curl php8.2-zip php8.2-gd php8.2-intl php8.2-bcmath composer
```

## 2. Create PostgreSQL Database & User

```bash
sudo -u postgres psql
```

```sql
CREATE DATABASE hamrodukaan;
CREATE USER hamrodukaan_user WITH ENCRYPTED PASSWORD 'YOUR_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON DATABASE hamrodukaan TO hamrodukaan_user;
\c hamrodukaan
GRANT ALL ON SCHEMA public TO hamrodukaan_user;
\q
```

## 3. Clone & Configure Laravel

```bash
git clone <YOUR_BACKEND_REPO_URL> /var/www/hamrodukaan-backend
cd /var/www/hamrodukaan-backend
composer install --no-dev --optimize-autoloader
cp .env.example .env
nano .env   # Set APP_URL, DB_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD
```

Then bootstrap the database, storage symlink (for the 40 loose-item PNG images), and caches:

```bash
php artisan key:generate
php artisan migrate --force --seed
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

Verify seeded rows in PostgreSQL:

```bash
php artisan tinker --execute="echo 'categories='.\App\Models\Category::count().' loose_items='.\App\Models\LooseItem::count().PHP_EOL;"
```

Expected output: `categories=9 loose_items=40`.

## 4. Keep Laravel Running on a Free Local Port

Pick a port **not** used by your existing 2 tunnels (e.g. `8090`).

### Quick test
```bash
php artisan serve --host=127.0.0.1 --port=8090
```

### Production systemd service (`/etc/systemd/system/hamrodukaan.service`)
```ini
[Unit]
Description=Hamro Dukan Laravel Backend
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/hamrodukaan-backend
ExecStart=/usr/bin/php artisan serve --host=127.0.0.1 --port=8090 --no-reload
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo chown -R www-data:www-data /var/www/hamrodukaan-backend/storage /var/www/hamrodukaan-backend/bootstrap/cache
sudo systemctl daemon-reload
sudo systemctl enable --now hamrodukaan
sudo systemctl status hamrodukaan
```

## 5. Add the New Cloudflare Tunnel Route

In your existing `cloudflared` config (usually `~/.cloudflared/config.yml` or `/etc/cloudflared/config.yml`), add your Hamro Dukan hostname pointing to `http://127.0.0.1:8090` — **or** create a 3rd tunnel in Cloudflare Zero Trust → Networks → Tunnels:

```yaml
ingress:
  # ... your existing 2 tunnel routes ...
  - hostname: api.hamrodukaan.com
    service: http://127.0.0.1:8090
  - service: http_status:404
```

Then route DNS (if using CLI-managed tunnel) and restart `cloudflared`:

```bash
cloudflared tunnel route dns <YOUR_TUNNEL_NAME> api.hamrodukaan.com
sudo systemctl restart cloudflared
```

> `bootstrap/app.php` already sets `$middleware->trustProxies(at: '*')` and `AppServiceProvider` forces HTTPS in `APP_ENV=production`, so all `image_url` and `/store/{slug}` links automatically use `https://`.

## 6. Smoke Test After Launch

```bash
curl https://api.hamrodukaan.com/api/v1/health
curl https://api.hamrodukaan.com/api/v1/loose-items?q=egg
curl -I https://api.hamrodukaan.com/storage/loose-items/egg-white.png
```

Then open in your browser:
- `https://api.hamrodukaan.com/admin` — sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`
- `https://api.hamrodukaan.com/store/hamro-demo-pasal` — demo storefront with WhatsApp checkout
