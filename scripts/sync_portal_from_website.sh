#!/usr/bin/env bash
set -euo pipefail

# Syncs the standalone PWA & Owner Web Portal (hamropasal/website)
# into backend/public/portal so Laravel serves everything on 1 domain & 1 port.

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT_DIR/hamropasal/website"
DEST="$ROOT_DIR/backend/public/portal"

if [ ! -d "$SRC" ]; then
  echo "Source website directory not found: $SRC" >&2
  exit 1
fi

mkdir -p "$DEST"

rsync -av --delete --delete-excluded \
  --exclude 'node_modules/' \
  --exclude 'www/' \
  --exclude 'android/' \
  --exclude 'ios/' \
  --exclude 'scripts/' \
  --exclude 'package.json' \
  --exclude 'package-lock.json' \
  --exclude 'capacitor.config.json' \
  --exclude 'CAPACITOR_SETUP.md' \
  --exclude '.gitignore' \
  --exclude '.DS_Store' \
  "$SRC/" "$DEST/"

echo "Synced PWA & Owner Portal -> $DEST"
