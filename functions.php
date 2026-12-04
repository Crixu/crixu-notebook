<?php
/**
 * Crixu Notebook theme setup and assets.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'after_setup_theme', function () {
	add_theme_support( 'wp-block-styles' );
	add_theme_support( 'editor-styles' );
	add_editor_style( 'style.css' );

	register_block_style( 'core/group', [
		'name'  => 'postit',
		'label' => __( 'Post-it Note', 'crixu-notebook' ),
	] );

	foreach ( [ 'core/heading', 'core/paragraph', 'core/post-title', 'core/post-excerpt' ] as $block ) {
		register_block_style( $block, [
			'name'  => 'type-on-scroll',
			'label' => __( 'Type on Scroll', 'crixu-notebook' ),
		] );
	}
} );

add_action( 'wp_enqueue_scripts', function () {
	wp_enqueue_style(
		'crixu-notebook-fonts',
		'https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Fraunces:opsz,wght@9..144,700;9..144,800&family=JetBrains+Mono:wght@500;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=swap',
		[],
		null
	);

	wp_enqueue_style(
		'crixu-notebook-style',
		get_stylesheet_uri(),
		[ 'crixu-notebook-fonts' ],
		wp_get_theme()->get( 'Version' )
	);

	wp_enqueue_script(
		'crixu-notebook-js',
		get_theme_file_uri( 'assets/js/notebook.js' ),
		[],
		wp_get_theme()->get( 'Version' ),
		true
	);
} );

// Prevent flash of wrong theme before hydration for Night Desk + Highlighter color
add_action( 'wp_head', function () {
	?>
	<script>
		(function () {
			try {
				if (localStorage.getItem('crixu_night') === '1') {
					document.documentElement.classList.add('crixu-night');
				}
				var m = localStorage.getItem('crixu_marker');
				if (m) {
					document.documentElement.style.setProperty('--marker', m);
				}
			} catch (e) {}
		})();
	</script>
	<?php
}, 1 );
