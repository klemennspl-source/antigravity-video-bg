#!/usr/bin/env bash
set -euo pipefail

APP_BUNDLE="${1:-/Applications/Antigravity.app}"
if [[ ! -d "$APP_BUNDLE" && -d "$HOME/Applications/Antigravity.app" ]]; then
  APP_BUNDLE="$HOME/Applications/Antigravity.app"
fi

RESOURCES_DIR="$APP_BUNDLE/Contents/Resources"
ASAR_PATH="$RESOURCES_DIR/app.asar"
BACKUP_PATH="$RESOURCES_DIR/app.asar.bak"
HASH_FILE="$RESOURCES_DIR/app.asar.patched.sha256"

echo "=== Restoring Original Google Antigravity (macOS) ==="

if [[ ! -f "$BACKUP_PATH" ]]; then
  echo "ERROR: Backup file app.asar.bak not found at: $BACKUP_PATH" >&2
  exit 1
fi

echo "[1/3] Stopping Google Antigravity..."
osascript -e 'tell application "Antigravity" to quit' >/dev/null 2>&1 || true
sleep 2
pkill -x "Antigravity" >/dev/null 2>&1 || true
sleep 1

echo "[2/3] Restoring app.asar from backup..."
cp -f "$BACKUP_PATH" "$ASAR_PATH"
rm -f "$HASH_FILE"

echo "[3/3] Starting Google Antigravity..."
open -a "$APP_BUNDLE"
