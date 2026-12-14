<?php
/**
 * Creates or updates the local test pages. Run inside the WordPress container through
 * scripts/test-pages.sh, never on a real site.
 *
 * Each file of test/blocks/ is the content of one Elementor HTML widget.
 * {{STORY_URL}} is replaced by a generated story image on this site,
 * {{OTHER_STORY_URL}} by an image on another domain (warning case).
 */

$_SERVER['HTTP_HOST'] = getenv( 'POCW_HOST' ) ? getenv( 'POCW_HOST' ) : 'localhost:8090';
require '/var/www/html/wp-load.php';

if ( 'local' !== wp_get_environment_type() ) {
	fwrite( STDERR, "Refusing to run: WP_ENVIRONMENT_TYPE is not 'local'.\n" );
	exit( 1 );
}

$blocks_dir = __DIR__ . '/blocks';

$pages = array(
	'pocw-test'     => array(
		'title'  => 'pocw Test (aggressives Theme-CSS)',
		'blocks' => array(
			'00-matomo-log.html',
			'01-hostile-css.html',
			'10-valid-full.html',
			'20-valid-minimal-h3.html',
			'30-invalid-json.html',
			'40-warnings.html',
			'50-missing-fields.html',
			'90-selftest.html',
		),
	),
	'pocw-test-mix' => array(
		'title'  => 'pocw Test (neben altem Widget)',
		'blocks' => array(
			'00-matomo-log.html',
			'10-valid-full.html',
			'old-widget.html', // only if scripts/test-pages.sh got OLD_WIDGET
			'90-selftest.html',
		),
	),
);

/** Story image 1080 x 1920 in the uploads folder of this site. */
function pocw_test_story_url() {
	$up   = wp_upload_dir();
	$path = $up['basedir'] . '/pocw-test-story.jpg';
	if ( ! file_exists( $path ) ) {
		$im  = imagecreatetruecolor( 1080, 1920 );
		$bg  = imagecolorallocate( $im, 124, 34, 115 );
		$fg  = imagecolorallocate( $im, 255, 255, 255 );
		imagefilledrectangle( $im, 0, 0, 1079, 1919, $bg );
		imagestring( $im, 5, 440, 700, 'pocw Test-Story', $fg );
		imagejpeg( $im, $path, 75 );
		imagedestroy( $im );
	}
	return $up['baseurl'] . '/pocw-test-story.jpg';
}

function pocw_test_id() {
	return substr( md5( uniqid( '', true ) ), 0, 7 );
}

$story = pocw_test_story_url();

foreach ( $pages as $slug => $page ) {
	$widgets = array();
	foreach ( $page['blocks'] as $file ) {
		$path = $blocks_dir . '/' . $file;
		if ( ! file_exists( $path ) ) {
			echo "  (skipped: $file)\n";
			continue;
		}
		$html      = strtr(
			file_get_contents( $path ),
			array(
				'{{STORY_URL}}'       => $story,
				'{{OTHER_STORY_URL}}' => 'https://pioneersofchange.org/wp-content/uploads/2026/11/test-story.jpg',
			)
		);
		$widgets[] = array(
			'id'         => pocw_test_id(),
			'elType'     => 'widget',
			'widgetType' => 'html',
			'settings'   => array( 'html' => $html ),
			'elements'   => array(),
		);
	}

	$data = array(
		array(
			'id'       => pocw_test_id(),
			'elType'   => 'container',
			'settings' => array( 'content_width' => 'boxed' ),
			'elements' => $widgets,
			'isInner'  => false,
		),
	);

	$existing = get_page_by_path( $slug, OBJECT, 'page' );
	$post_id  = $existing ? $existing->ID : wp_insert_post(
		array(
			'post_type'   => 'page',
			'post_status' => 'publish',
			'post_title'  => $page['title'],
			'post_name'   => $slug,
		),
		true
	);
	if ( is_wp_error( $post_id ) ) {
		fwrite( STDERR, $post_id->get_error_message() . "\n" );
		exit( 1 );
	}

	update_post_meta( $post_id, '_elementor_edit_mode', 'builder' );
	update_post_meta( $post_id, '_elementor_template_type', 'wp-page' );
	update_post_meta( $post_id, '_elementor_version', defined( 'ELEMENTOR_VERSION' ) ? ELEMENTOR_VERSION : '' );
	update_post_meta( $post_id, '_elementor_data', wp_slash( wp_json_encode( $data ) ) );
	delete_post_meta( $post_id, '_elementor_element_cache' );

	echo '  ' . get_permalink( $post_id ) . ' (' . count( $widgets ) . " widgets)\n";
}

if ( class_exists( '\Elementor\Plugin' ) ) {
	\Elementor\Plugin::$instance->files_manager->clear_cache();
}
echo "Story image: $story\n";
