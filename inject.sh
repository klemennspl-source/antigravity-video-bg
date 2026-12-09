#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

APP_BUNDLE="${1:-/Applications/Antigravity.app}"
if [[ ! -d "$APP_BUNDLE" && -d "$HOME/Applications/Antigravity.app" ]]; then
  APP_BUNDLE="$HOME/Applications/Antigravity.app"
fi

RESOURCES_DIR="$APP_BUNDLE/Contents/Resources"
ASAR_PATH="$RESOURCES_DIR/app.asar"
BACKUP_PATH="$RESOURCES_DIR/app.asar.bak"
HASH_FILE="$RESOURCES_DIR/app.asar.patched.sha256"
UNPACKED_PATH="$RESOURCES_DIR/app.asar.unpacked"
PATCH_SCRIPT="$SCRIPT_DIR/patch.js"

echo "=== Google Antigravity Studio v6 Injector (macOS) ==="

if [[ ! -f "$ASAR_PATH" ]]; then
  echo "ERROR: Antigravity app.asar not found at: $ASAR_PATH" >&2
  echo "Pass custom bundle path as first argument: ./inject.sh /path/to/Antigravity.app" >&2
  exit 1
fi

echo "[1/6] Stopping Google Antigravity..."
osascript -e 'tell application "Antigravity" to quit' >/dev/null 2>&1 || true
sleep 2
pkill -x "Antigravity" >/dev/null 2>&1 || true
sleep 1

# SHA-256 Update Guard: detect if Antigravity auto-updated app.asar since last patch
CUR_HASH="$(shasum -a 256 "$ASAR_PATH" | awk '{print $1}')"
if [[ ! -f "$BACKUP_PATH" ]]; then
  echo "[2/6] Creating clean backup app.asar.bak..."
  cp -f "$ASAR_PATH" "$BACKUP_PATH"
elif [[ -f "$HASH_FILE" ]]; then
  LAST_HASH="$(tr -d '[:space:]' < "$HASH_FILE")"
  if [[ -n "$LAST_HASH" && "$LAST_HASH" != "$CUR_HASH" ]]; then
    echo "[2/6] Antigravity update detected! Refreshing app.asar.bak from new version..."
    cp -f "$ASAR_PATH" "$BACKUP_PATH"
  else
    echo "[2/6] Using existing clean app.asar.bak as base."
  fi
else
  echo "[2/6] Using existing app.asar.bak as base."
fi

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT
EXTRACT_DIR="$WORK_DIR/extracted"
TEMP_ASAR="$WORK_DIR/app.asar"
TEMP_UNPACKED="$WORK_DIR/app.asar.unpacked"

echo "[3/6] Extracting app.asar..."
cp -f "$BACKUP_PATH" "$TEMP_ASAR"
if [[ -d "$UNPACKED_PATH" ]]; then
  cp -R "$UNPACKED_PATH" "$TEMP_UNPACKED"
fi

npx --yes @electron/asar extract "$TEMP_ASAR" "$EXTRACT_DIR"

echo "[4/6] Building & injecting Antigravity Studio v6..."
node "$PATCH_SCRIPT" "$EXTRACT_DIR" "$SCRIPT_DIR"

echo "[5/6] Repacking app.asar..."
NEW_ASAR="$WORK_DIR/app_patched.asar"
npx --yes @electron/asar pack "$EXTRACT_DIR" "$NEW_ASAR" --unpack "**/node_modules/chrome-devtools-mcp/**"
cp -f "$NEW_ASAR" "$ASAR_PATH"

PATCHED_HASH="$(shasum -a 256 "$ASAR_PATH" | awk '{print $1}')"
printf "%s" "$PATCHED_HASH" > "$HASH_FILE"

echo "[6/6] Re-signing app bundle (ad-hoc) for macOS..."
if ! codesign --force --deep --sign - "$APP_BUNDLE"; then
  echo "WARNING: codesign failed. If Antigravity is in /Applications, try running with sudo or sign manually:" >&2
  echo "  sudo codesign --force --deep --sign - \"$APP_BUNDLE\"" >&2
fi

echo "Done! Starting Google Antigravity..."
open -a "$APP_BUNDLE"
