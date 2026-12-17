<?php
/**
 * Plugin Name:       POCS Weiterempfehlen
 * Description:       Weiterempfehlen-Widget (Teilen-Bereich) für Pioneers-of-Change-Seiten. Pro Seite genügt ein kurzer JSON-Block in einem Elementor-HTML-Widget.
 * Version:           0.2.1
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            Florent Gabillon
 * License:           GPL-2.0-or-later
 * Text Domain:       pocs-weiterempfehlen
 * Update URI:        https://github.com/esitsolf/pocs-weiterempfehlen
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'POCS_W_VERSION', '0.2.1' );
define( 'POCS_W_FILE', __FILE__ );
define( 'POCS_W_URL', plugin_dir_url( __FILE__ ) );
define( 'POCS_W_REPO', 'https://github.com/esitsolf/pocs-weiterempfehlen/' );

/**
 * Updates from the GitHub releases of the public repository.
 *
 * Plugin Update Checker (lib/, MIT) reads the latest published release and installs
 * its ZIP asset (built by the GitHub Action). Rules:
 * - Only a published release with a matching ZIP asset counts. Drafts are never seen.
 * - No fallback to tags or to the main branch: their source zipball has the wrong
 *   folder layout, and a pushed tag must not reach the sites before the release is
 *   published.
 * - No token: the repository is public.
 */
function pocs_w_init_updates() {
	$puc = __DIR__ . '/lib/plugin-update-checker/plugin-update-checker.php';
	if ( ! is_readable( $puc ) ) {
		return;
	}
	require_once $puc;

	$checker = \YahnisElsts\PluginUpdateChecker\v6\PucFactory::buildUpdateChecker(
		POCS_W_REPO,
		POCS_W_FILE,
		'pocs-weiterempfehlen'
	);
	$checker->setBranch( 'main' );

	$checker->getVcsApi()->enableReleaseAssets(
		'/^pocs-weiterempfehlen-[0-9]+\.[0-9]+\.[0-9]+\.zip$/',
		\YahnisElsts\PluginUpdateChecker\v6p0\Vcs\Api::REQUIRE_RELEASE_ASSETS
	);

	$checker->addFilter(
		'vcs_update_detection_strategies',
		static function ( $strategies ) {
			$key = \YahnisElsts\PluginUpdateChecker\v6p0\Vcs\Api::STRATEGY_LATEST_RELEASE;
			return isset( $strategies[ $key ] ) ? array( $key => $strategies[ $key ] ) : array();
		}
	);
}
pocs_w_init_updates();

/**
 * Automatic updates for this plugin only. Every other plugin keeps its own setting.
 *
 * @param bool|null $update Current decision.
 * @param object    $item   Update offer (has ->plugin for plugins).
 * @return bool|null
 */
function pocs_w_auto_update( $update, $item ) {
	if ( is_object( $item ) && isset( $item->plugin ) && plugin_basename( POCS_W_FILE ) === $item->plugin ) {
		return true;
	}
	return $update;
}
add_filter( 'auto_update_plugin', 'pocs_w_auto_update', 10, 2 );

/**
 * Front-end assets.
 *
 * One small deferred script on every front-end page (also inside the Elementor
 * preview). It stops right away when the page has no `.pocw` block. Detecting the
 * block in PHP is not reliable (Elementor element cache, page builders), so the
 * script decides in the browser.
 *
 * The stylesheet is not enqueued: the script loads it inside each widget's
 * shadow root, where the page and theme CSS cannot reach.
 */
function pocs_w_enqueue_assets() {
	$handle = 'pocs-weiterempfehlen';

	wp_register_script(
		$handle,
		POCS_W_URL . 'assets/pocw.js',
		array(),
		POCS_W_VERSION,
		array(
			'in_footer' => true,
			'strategy'  => 'defer',
		)
	);

	$env = array(
		'version' => POCS_W_VERSION,
		'css'     => add_query_arg( 'ver', POCS_W_VERSION, POCS_W_URL . 'assets/pocw.css' ),
		// Errors in a block are shown only to people who can edit content.
		// Page caches serve logged-out visitors, who always get false here.
		'canEdit' => current_user_can( 'edit_posts' ),
	);
	wp_add_inline_script( $handle, 'window.pocwEnv=' . wp_json_encode( $env ) . ';', 'before' );

	wp_enqueue_script( $handle );
}
add_action( 'wp_enqueue_scripts', 'pocs_w_enqueue_assets' );
