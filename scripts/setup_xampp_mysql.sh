#!/usr/bin/env bash
set -euo pipefail

# Hamro Pasal — Import loose items & schema into XAMPP MySQL and verify!
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SQL_FILE="$BACKEND_DIR/database/hamropasal_mysql.sql"

if [ -x "/Applications/XAMPP/xamppfiles/bin/mysql" ]; then
  MYSQL_BIN="/Applications/XAMPP/xamppfiles/bin/mysql"
elif command -v mysql >/dev/null 2>&1; then
  MYSQL_BIN="$(command -v mysql)"
else
  echo "ERROR: MySQL binary not found. Install XAMPP first and start MySQL."
  exit 1
fi

echo "Using MySQL: $MYSQL_BIN"
echo "Importing $SQL_FILE ..."
"$MYSQL_BIN" -u root -h 127.0.0.1 -P 3306 < "$SQL_FILE"

echo "Verifying imported rows..."
"$MYSQL_BIN" -u root -h 127.0.0.1 -P 3306 -D hamropasal -e "
  SELECT 'categories' AS tbl, COUNT(*) AS row_count FROM categories
  UNION ALL
  SELECT 'loose_items' AS tbl, COUNT(*) AS row_count FROM loose_items;
  SELECT id, name, name_ne, default_unit, suggested_sell_price, image_path
  FROM loose_items
  ORDER BY id
  LIMIT 10;
"

# Copy loose-item & category PNGs into XAMPP htdocs if present so images resolve over HTTP immediately
if [ -d "/Applications/XAMPP/xamppfiles/htdocs" ]; then
  TARGET="/Applications/XAMPP/xamppfiles/htdocs/hamropasal-media"
  mkdir -p "$TARGET"
  cp -R "$BACKEND_DIR/storage/app/public/loose-items" "$TARGET/"
  cp -R "$BACKEND_DIR/storage/app/public/categories" "$TARGET/"
  echo "Copied images to $TARGET (accessible at http://localhost/hamropasal-media/loose-items/egg-white.png)"
fi

echo "Done! MySQL database 'hamropasal' is loaded and verified."
