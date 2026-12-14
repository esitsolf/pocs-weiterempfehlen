#!/usr/bin/env bash
# Builds an installable plugin zip from the COMMITTED files of plugin/pocs-weiterempfehlen/.
# Output: dist/pocs-weiterempfehlen-<version>.zip
set -euo pipefail

cd "$(dirname "$0")/.."

SLUG="pocs-weiterempfehlen"
PLUGIN_DIR="plugin/${SLUG}"
MAIN_FILE="${PLUGIN_DIR}/${SLUG}.php"

if [ ! -f "$MAIN_FILE" ]; then
  echo "Plugin main file not found: $MAIN_FILE" >&2
  exit 1
fi

# Version from the plugin header and from the PHP constant: both must match.
HEADER_VERSION=$(sed -n 's/^[[:space:]]*\*[[:space:]]*Version:[[:space:]]*\([^[:space:]]*\).*/\1/p' "$MAIN_FILE" | head -n1)
CONST_VERSION=$(sed -n "s/.*define([[:space:]]*'POCS_W_VERSION'[[:space:]]*,[[:space:]]*'\([^']*\)'.*/\1/p" "$MAIN_FILE" | head -n1)

if [ -z "$HEADER_VERSION" ] || [ "$HEADER_VERSION" != "$CONST_VERSION" ]; then
  echo "Version mismatch in $MAIN_FILE: header='${HEADER_VERSION}' constant='${CONST_VERSION}'." >&2
  exit 1
fi
VERSION="$HEADER_VERSION"

# git archive only packs committed files: refuse to build if the plugin has pending changes.
if [ -n "$(git status --porcelain -- "$PLUGIN_DIR")" ]; then
  echo "Uncommitted changes in $PLUGIN_DIR. Commit first:" >&2
  git status --short -- "$PLUGIN_DIR" >&2
  exit 1
fi

# Pure ASCII assets (see CLAUDE.md).
if LC_ALL=C grep -nP '[^\x00-\x7F]' "$PLUGIN_DIR/assets/pocw.js" "$PLUGIN_DIR/assets/pocw.css"; then
  echo "Non-ASCII characters found in the assets." >&2
  exit 1
fi

OUT="dist/${SLUG}-${VERSION}.zip"
mkdir -p dist
rm -f "$OUT"
git archive --format=zip --prefix="${SLUG}/" -o "$OUT" "HEAD:${PLUGIN_DIR}"

if ! unzip -l "$OUT" | grep -q " ${SLUG}/${SLUG}.php$"; then
  echo "Zip is missing ${SLUG}/${SLUG}.php" >&2
  exit 1
fi

echo "Built $OUT (version $VERSION, commit $(git rev-parse --short HEAD))"
unzip -l "$OUT"
