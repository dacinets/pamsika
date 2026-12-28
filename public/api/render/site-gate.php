<?php
/**
 * Every page request lands here while the site switch is on (public_html/.htaccess),
 * unless the visitor carries a valid preview cookie. Shows the Coming soon or
 * Maintenance page in place of the page asked for. Needs no config or database.
 */
declare(strict_types=1);
require_once __DIR__ . '/../inc/site-mode.php';

$mode = site_mode();
$uri = (string)($_SERVER['REQUEST_URI'] ?? '/');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('X-Pamsika-Site-Mode: ' . $mode);

$safe = str_starts_with($uri, '/') && !str_starts_with($uri, '//') && !str_contains($uri, '\\');
// The switch went off a moment ago: the server no longer sends anyone here.
if ($mode === 'live') {
    header('Location: ' . ($safe ? $uri : '/'), true, 302);
    exit;
}
// A valid preview cookie the server's own check missed (php -S, unusual hosts): show the page.
if (site_pass_has_cookie() && $safe) {
    $path = (string)(parse_url($uri, PHP_URL_PATH) ?: '/');
    $file = dirname(__DIR__, 2) . str_replace('..', '', $path) . (str_ends_with($path, '/') ? 'index.html' : '');
    if (is_file($file) && str_ends_with($file, '.html')) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($file);
        exit;
    }
}

$page = dirname(__DIR__, 2) . '/' . $mode . '/index.html';
if ($mode === 'maintenance') {
    http_response_code(503);
    header('Retry-After: 900');
} elseif (($_SERVER['REDIRECT_REDIRECT_STATUS'] ?? $_SERVER['REDIRECT_STATUS'] ?? '') === '404') {
    http_response_code(404); // a missing file: keep the 404, show the Coming soon page
} else {
    http_response_code(200);
}
header('Content-Type: text/html; charset=utf-8');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'HEAD') {
    exit;
}
if (is_file($page)) {
    readfile($page);
} else {
    echo '<!doctype html><meta charset="utf-8"><title>Pamsika</title><body style="font:18px/1.6 system-ui;background:#05070d;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0"><p>',
        $mode === 'maintenance' ? 'Pamsika is getting a small update. Back in a few minutes.' : 'Pamsika is opening soon.', '</p>';
}
