#!/usr/bin/env bash
set -euo pipefail

# Reproducible offline packaging script for Informatik Lern-Suite:
# 1. dist/informatik-lern-suite-standard.zip  (complete offline bundle incl. MP4/M4A)
# 2. dist/informatik-lern-suite-lite.zip      (compact offline bundle without MP4/M4A,
#                                              manifest.json video/audio set to "standard_only" -> zero 404s!)

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/dist"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

mkdir -p "$DIST"

echo "=== 1. Vorab-Testsuite ausfuehren ==="
(cd "$ROOT" && ./run_tests.sh)

echo "=== 2. Standard-Paket zusammenstellen ==="
STD_DIR="$TMP/informatik-lern-suite-standard"
mkdir -p "$STD_DIR"
rsync -a --exclude='.git' --exclude='dist' --exclude='node_modules' --exclude='*.zip' "$ROOT/" "$STD_DIR/"

# Ensure zero symlinks in archive (avoid SIGPIPE fail-open with pipefail)
if [ -n "$(find "$STD_DIR" -type l -print -quit)" ]; then
  echo "ERROR: Symlinks found in staging directory!" >&2
  exit 1
fi

rm -f "$DIST/informatik-lern-suite-standard.zip" "$DIST/informatik-lern-suite-lite.zip"
(cd "$TMP" && zip -q -r "$DIST/informatik-lern-suite-standard.zip" "informatik-lern-suite-standard")

echo "=== 3. Lite-Paket zusammenstellen (ohne MP4/M4A, 0 Browser-404s) ==="
LITE_DIR="$TMP/informatik-lern-suite-lite"
cp -a "$STD_DIR" "$LITE_DIR"

# Remove large video/audio files in Lite copy
find "$LITE_DIR/trainers" -type f \( -name '*.mp4' -o -name '*.m4a' \) -delete

# Rewrite only "included" video & audio entries to "standard_only" in Lite copy (preserve "pending")
node -e '
const fs = require("fs");
const path = require("path");
const trainersDir = path.join(process.argv[1], "trainers");
for (const entry of fs.readdirSync(trainersDir)) {
  const mPath = path.join(trainersDir, entry, "media", "manifest.json");
  if (!fs.existsSync(mPath)) continue;
  const m = JSON.parse(fs.readFileSync(mPath, "utf8"));
  if (m.media?.video?.status === "included") { m.media.video.status = "standard_only"; delete m.media.video.file; }
  if (m.media?.audio?.status === "included") { m.media.audio.status = "standard_only"; delete m.media.audio.file; }
  fs.writeFileSync(mPath, JSON.stringify(m, null, 2) + "\n");
}
' "$LITE_DIR"

# Verify Lite staging bundle passes test_theory_media.mjs with zero missing files!
(cd "$LITE_DIR" && node tests/test_theory_media.mjs)

(cd "$TMP" && zip -q -r "$DIST/informatik-lern-suite-lite.zip" "informatik-lern-suite-lite")

echo "=== Fertig ==="
ls -lh "$DIST/informatik-lern-suite-standard.zip" "$DIST/informatik-lern-suite-lite.zip"
