#!/usr/bin/env bash
# Creates or updates the local test pages (Elementor, one HTML widget per test block):
#   /pocw-test/      aggressive theme CSS, valid and broken blocks, two widgets on one page
#   /pocw-test-mix/  one new widget next to an old poc- widget (if OLD_WIDGET is given)
# Usage: bash scripts/test-pages.sh [OLD_WIDGET=/path/to/old-widget.html]
# Local only: never run this against a real site.
set -euo pipefail

cd "$(dirname "$0")/.."

CONTAINER="${POCW_CONTAINER:-pocs-spenden-formular-wordpress-1}"
TMP="/tmp/pocw-test"

docker exec -u root "$CONTAINER" rm -rf "$TMP"
docker cp test "$CONTAINER:$TMP"
if [ -n "${OLD_WIDGET:-}" ]; then
  docker cp "$OLD_WIDGET" "$CONTAINER:$TMP/blocks/old-widget.html"
fi
docker exec -u root "$CONTAINER" chown -R www-data:www-data "$TMP"
docker exec -u www-data "$CONTAINER" php "$TMP/create-test-pages.php"
docker exec -u root "$CONTAINER" rm -rf "$TMP"
