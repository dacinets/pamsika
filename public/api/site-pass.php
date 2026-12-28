<?php
/**
 * GET /preview/<key>/ (rewritten here by .htaccess) — a preview link from Admin → Site.
 * Gives the visitor the preview cookie for 30 days, so they see the real site while
 * Coming soon or Maintenance is on, then sends them to the home page.
 */
declare(strict_types=1);
require_once __DIR__ . '/inc/site-mode.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('Referrer-Policy: no-referrer');
$key = is_string($_GET['key'] ?? null) ? $_GET['key'] : '';
if (site_pass_valid($key)) {
    give_site_pass($key);
}
// An old or mistyped link just shows whatever everyone else sees.
header('Location: /', true, 302);
