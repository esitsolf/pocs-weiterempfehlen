#!/usr/bin/env bash
# Copies plugin/pocs-weiterempfehlen into the local WordPress container and activates it.
# The local site belongs to another project's Docker stack: nothing there is changed except
# this plugin's folder inside the container (no bind mount, no compose change).
set -euo pipefail

cd "$(dirname "$0")/.."

CONTAINER="${POCW_CONTAINER:-pocs-spenden-formular-wordpress-1}"
SLUG="pocs-weiterempfehlen"
DEST="/var/www/html/wp-content/plugins"

if ! docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null | grep -q true; then
  echo "Container $CONTAINER is not running." >&2
  exit 1
fi

# Pure ASCII check (see CLAUDE.md).
if LC_ALL=C grep -nP '[^\x00-\x7F]' "plugin/$SLUG/assets/pocw.js" "plugin/$SLUG/assets/pocw.css"; then
  echo "Non-ASCII characters found in the assets (see lines above). Escape them as \\uXXXX." >&2
  exit 1
fi

echo "==> Copying plugin into $CONTAINER"
docker exec -u root "$CONTAINER" rm -rf "$DEST/$SLUG"
docker cp "plugin/$SLUG" "$CONTAINER:$DEST/$SLUG"
docker exec -u root "$CONTAINER" chown -R www-data:www-data "$DEST/$SLUG"

echo "==> PHP syntax"
docker exec "$CONTAINER" sh -c "find '$DEST/$SLUG' -name '*.php' -exec php -l {} \;"

echo "==> Activating"
docker exec -i -u www-data "$CONTAINER" php <<'PHP'
<?php
$_SERVER['HTTP_HOST'] = 'localhost';
require '/var/www/html/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';
$file = 'pocs-weiterempfehlen/pocs-weiterempfehlen.php';
$result = activate_plugin( $file );
if ( is_wp_error( $result ) ) {
	fwrite( STDERR, 'Activation failed: ' . $result->get_error_message() . "\n" );
	exit( 1 );
}
$data = get_plugin_data( WP_PLUGIN_DIR . '/' . $file, false, false );
echo 'Active: ' . $data['Name'] . ' ' . $data['Version'] . "\n";
PHP
