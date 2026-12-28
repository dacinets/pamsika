<?php
/**
 * The site switch: Live, Coming soon or Maintenance (Admin → Site).
 *
 * State is two kinds of plain file in public_html/api/state/, so the web server can
 * check it on every request without PHP or the database (see the "Coming soon and
 * maintenance switch" rules in public_html/.htaccess):
 *   site-mode      exists while the switch is on; holds "coming-soon" or "maintenance".
 *   pass-<key>     one file per preview key. A visitor whose pm_preview cookie equals a
 *                  key sees the real site. Admins get the cookie from the dashboard;
 *                  anyone else gets it from a preview link (/preview/<key>/).
 * Files rather than the settings table so the switch still works when the database
 * doesn't, which is exactly when maintenance mode is wanted.
 */

declare(strict_types=1);

const SITE_MODES = ['live', 'coming-soon', 'maintenance'];
const SITE_PASS_COOKIE = 'pm_preview';
const SITE_PASS_DAYS = 30;

function site_state_dir(): string
{
    return dirname(__DIR__) . '/state';
}

/** 'live', 'coming-soon' or 'maintenance'. An unreadable or odd file counts as coming soon, never live. */
function site_mode(): string
{
    $file = site_state_dir() . '/site-mode';
    if (!is_file($file)) {
        return 'live';
    }
    $mode = trim((string)@file_get_contents($file));
    return $mode === 'maintenance' ? 'maintenance' : 'coming-soon';
}

function site_state_write(string $name, string $content): void
{
    $dir = site_state_dir();
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
        throw new RuntimeException('The folder api/state could not be created. Check that public_html/api is writable.');
    }
    if (!is_file($dir . '/.htaccess')) {
        @file_put_contents($dir . '/.htaccess', "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n</IfModule>\n");
    }
    $tmp = $dir . '/.' . $name . '.' . bin2hex(random_bytes(4));
    if (@file_put_contents($tmp, $content, LOCK_EX) === false || !@rename($tmp, $dir . '/' . $name)) {
        @unlink($tmp);
        throw new RuntimeException('The switch could not be saved in api/state. Check that the folder is writable.');
    }
    @chmod($dir . '/' . $name, 0644);
}

function set_site_mode(string $mode): void
{
    if (!in_array($mode, SITE_MODES, true)) {
        throw new InvalidArgumentException('Unknown site mode.');
    }
    if ($mode === 'live') {
        $file = site_state_dir() . '/site-mode';
        if (is_file($file) && !@unlink($file)) {
            throw new RuntimeException('The switch could not be turned off. Delete public_html/api/state/site-mode in File Manager.');
        }
        return;
    }
    site_pass_key(); // make sure a key exists before visitors are shut out
    site_state_write('site-mode', $mode . "\n");
}

/** The current preview key, created on first use. */
function site_pass_key(): string
{
    foreach (glob(site_state_dir() . '/pass-*') ?: [] as $f) {
        $key = substr(basename($f), 5);
        if (preg_match('/^[a-f0-9]{32}$/', $key)) {
            return $key;
        }
    }
    $key = bin2hex(random_bytes(16));
    site_state_write('pass-' . $key, '');
    return $key;
}

/** New key: every old preview link and cookie stops working. */
function reset_site_pass_key(): string
{
    foreach (glob(site_state_dir() . '/pass-*') ?: [] as $f) {
        @unlink($f);
    }
    return site_pass_key();
}

function site_pass_valid(string $key): bool
{
    return preg_match('/^[a-f0-9]{32}$/', $key) === 1 && is_file(site_state_dir() . '/pass-' . $key);
}

function site_pass_has_cookie(): bool
{
    $c = $_COOKIE[SITE_PASS_COOKIE] ?? '';
    return is_string($c) && site_pass_valid($c);
}

function give_site_pass(string $key): void
{
    $secure = (($_SERVER['HTTPS'] ?? '') !== '' && ($_SERVER['HTTPS'] ?? '') !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    setcookie(SITE_PASS_COOKIE, $key, ['expires' => time() + SITE_PASS_DAYS * 86400, 'path' => '/', 'secure' => $secure, 'httponly' => true, 'samesite' => 'Lax']);
}
