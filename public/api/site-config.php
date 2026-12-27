<?php
/** GET /api/site-config.php — public settings the static pages need at run time (no secrets). */
declare(strict_types=1);
require __DIR__ . '/inc/bootstrap.php';
require_method('GET');
header('Cache-Control: public, max-age=300');
http_response_code(200);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
echo json_encode(['turnstileSiteKey' => turnstile_site_key()]);
