<?php
/**
 * Plugin Name:       POCS Weiterempfehlen
 * Description:       Weiterempfehlen-Widget (Teilen-Bereich) für Pioneers-of-Change-Seiten. Pro Seite genügt ein kurzer JSON-Block in einem Elementor-HTML-Widget.
 * Version:           0.1.0
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            Florent Gabillon
 * License:           GPL-2.0-or-later
 * Text Domain:       pocs-weiterempfehlen
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'POCS_W_VERSION', '0.1.0' );
define( 'POCS_W_FILE', __FILE__ );
define( 'POCS_W_URL', plugin_dir_url( __FILE__ ) );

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
