<?php
// Router for `php -S` that mimics Apache on Bluehost for local testing of out/.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = $_SERVER['DOCUMENT_ROOT'] . $path;
// Coming soon / Maintenance switch, as in .htaccess.
if (preg_match('#^/preview/([a-f0-9]{32})/?$#', $path, $m)) { $_GET['key'] = $m[1]; require $_SERVER['DOCUMENT_ROOT'] . '/api/site-pass.php'; return true; }
if (is_file($_SERVER['DOCUMENT_ROOT'] . '/api/state/site-mode')
    && !(preg_match('/^[a-f0-9]{32}$/', (string)($_COOKIE['pm_preview'] ?? '')) && is_file($_SERVER['DOCUMENT_ROOT'] . '/api/state/pass-' . $_COOKIE['pm_preview']))
    && !preg_match('#^/(?:_next|api|admin|media|fonts|brand|og|uploads|coming-soon|maintenance|preview)(?:/|$)#', $path)
    && !preg_match('#^/account/(?:sign-in|reset|verify)(?:/|$)#', $path)
    && !preg_match('#\.(?!html$)[A-Za-z0-9]{1,8}$#', $path)) {
    require $_SERVER['DOCUMENT_ROOT'] . '/api/render/site-gate.php';
    return true;
}
// Same rewrites as .htaccess for the PHP-rendered Creators' Work pages.
if (preg_match('#^/creators-shell(/|$)#', $path)) { http_response_code(404); return true; }
if (preg_match('#^/creators/?$#', $path)) { require $_SERVER['DOCUMENT_ROOT'] . '/api/render/creators.php'; return true; }
if (preg_match('#^/creators/([a-z0-9-]{3,30})/?$#', $path, $m)) { $_GET['handle'] = $m[1]; require $_SERVER['DOCUMENT_ROOT'] . '/api/render/creator.php'; return true; }
if (preg_match('#^/briefs/?$#', $path)) { require $_SERVER['DOCUMENT_ROOT'] . '/api/render/jobs.php'; return true; }
if (preg_match('#^/briefs/([0-9]{1,10})/?$#', $path, $m)) { $_GET['id'] = $m[1]; require $_SERVER['DOCUMENT_ROOT'] . '/api/render/job.php'; return true; }
if ($path === '/sitemap-creators.xml') { require $_SERVER['DOCUMENT_ROOT'] . '/api/render/sitemap-creators.php'; return true; }
if (is_dir($file) && is_file(rtrim($file, '/') . '/index.html')) {
    if (!str_ends_with($path, '/')) { header('Location: ' . $path . '/', true, 301); return true; }
    readfile(rtrim($file, '/') . '/index.html');
    return true;
}
if (str_starts_with($path, '/api/inc/')) { http_response_code(403); return true; }
// Local uploads live in tools/dev-data/uploads.
if (str_starts_with($path, '/uploads/') && !str_contains($path, '..')) {
    $f = __DIR__ . '/dev-data' . $path;
    if (is_file($f)) { header('Content-Type: ' . (mime_content_type($f) ?: 'application/octet-stream')); header('X-Content-Type-Options: nosniff'); readfile($f); return true; }
}
if (is_file($file)) { return false; }
http_response_code(404);
readfile($_SERVER['DOCUMENT_ROOT'] . '/404.html');
return true;
