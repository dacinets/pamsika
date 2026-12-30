<?php
/**
 * Shared bootstrap for every Pamsika API endpoint.
 *
 * Loads private configuration from outside the web root, opens the database,
 * and provides JSON, security, rate-limit and session helpers. Endpoints
 * include this file first and never echo anything themselves.
 */

declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '0');

const PAMSIKA_CONFIG_FILE = 'pamsika-config.php';

function pamsika_config(): array
{
    static $config = null;
    if ($config !== null) {
        return $config;
    }

    // public_html/api/inc/bootstrap.php -> /home/<user>/private/pamsika-config.php
    $candidates = array_filter([
        getenv('PAMSIKA_CONFIG') ?: null,
        dirname(__DIR__, 3) . '/private/' . PAMSIKA_CONFIG_FILE,
        dirname(__DIR__, 4) . '/private/' . PAMSIKA_CONFIG_FILE,
    ]);
    foreach ($candidates as $path) {
        if (is_file($path) && is_readable($path)) {
            $loaded = require $path;
            if (is_array($loaded)) {
                return $config = $loaded;
            }
        }
    }

    error_log('Pamsika: configuration file not found');
    json_response(503, ['error' => 'The service is not configured yet. Please try again later.']);
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $cfg = pamsika_config()['db'] ?? [];
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 5,
    ];

    try {
        if (($cfg['driver'] ?? 'mysql') === 'sqlite') {
            // Local development only.
            $pdo = new PDO('sqlite:' . $cfg['path'], null, null, $options);
            $pdo->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;');
        } else {
            $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $cfg['host'] ?? 'localhost', (int)($cfg['port'] ?? 3306), $cfg['database'] ?? '');
            $pdo = new PDO($dsn, $cfg['username'] ?? '', $cfg['password'] ?? '', $options);
            $pdo->exec("SET time_zone = '+00:00'");
        }
    } catch (PDOException $e) {
        error_log('Pamsika: database connection failed: ' . $e->getMessage());
        json_response(503, ['error' => 'The service is temporarily unavailable. Please try again shortly.']);
    }

    return $pdo;
}

function is_sqlite(): bool
{
    return db()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite';
}

function now_utc(): string
{
    return gmdate('Y-m-d H:i:s');
}

function json_response(int $status, array $payload): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex, nofollow');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function require_method(string ...$methods): void
{
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', $methods, true)) {
        header('Allow: ' . implode(', ', $methods));
        json_response(405, ['error' => 'Method not allowed.']);
    }
}

/** Rejects cross-site browser requests. Same-origin fetches always send Origin on POST. */
function require_same_origin(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $scheme = is_https() ? 'https' : 'http';
    $self = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? '');
    $allowed = array_merge([$self], pamsika_config()['app']['allowed_origins'] ?? []);
    if ($origin === '' || !in_array($origin, $allowed, true)) {
        json_response(403, ['error' => 'Please use the Pamsika website to send this request.']);
    }
}

/** Reads a bounded JSON body. */
function read_json_body(int $maxBytes = 24000): array
{
    $length = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($length > $maxBytes) {
        json_response(413, ['error' => 'Your message is too long. Please shorten it.']);
    }
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if ($raw === false || strlen($raw) > $maxBytes) {
        json_response(413, ['error' => 'Your message is too long. Please shorten it.']);
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        json_response(400, ['error' => 'Check your details and try again.']);
    }
    return $data;
}

/**
 * Cloudflare's published edge ranges (https://www.cloudflare.com/ips/, checked December 2026).
 * Override with security.trusted_proxies in the private config if Cloudflare adds ranges.
 */
const CLOUDFLARE_RANGES = [
    '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18',
    '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
    '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
    '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];

function ip_in_range(string $ip, string $cidr): bool
{
    [$subnet, $bits] = array_pad(explode('/', $cidr, 2), 2, null);
    $ipBin = @inet_pton($ip);
    $subBin = @inet_pton((string)$subnet);
    if ($ipBin === false || $subBin === false || strlen($ipBin) !== strlen($subBin)) {
        return false;
    }
    $bits = $bits === null ? strlen($ipBin) * 8 : (int)$bits;
    $bytes = intdiv($bits, 8);
    if (strncmp($ipBin, $subBin, $bytes) !== 0) {
        return false;
    }
    $rem = $bits % 8;
    if ($rem === 0) {
        return true;
    }
    $mask = (0xff << (8 - $rem)) & 0xff;
    return (ord($ipBin[$bytes]) & $mask) === (ord($subBin[$bytes]) & $mask);
}

/** True when the direct peer is a proxy we trust (Cloudflare's edge, or ranges set in the config). */
function request_via_trusted_proxy(): bool
{
    static $trusted = null;
    if ($trusted !== null) {
        return $trusted;
    }
    $peer = $_SERVER['REMOTE_ADDR'] ?? '';
    $ranges = pamsika_config()['security']['trusted_proxies'] ?? CLOUDFLARE_RANGES;
    foreach (is_array($ranges) ? $ranges : [] as $cidr) {
        if (is_string($cidr) && ip_in_range($peer, $cidr)) {
            return $trusted = true;
        }
    }
    return $trusted = false;
}

/**
 * The visitor's address. Behind Cloudflare, REMOTE_ADDR is Cloudflare's edge, so the real address
 * comes from CF-Connecting-IP, trusted only when the request really arrived from Cloudflare.
 */
function client_ip(): string
{
    $peer = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    if (request_via_trusted_proxy()) {
        $real = trim((string)($_SERVER['HTTP_CF_CONNECTING_IP'] ?? ''));
        if ($real !== '' && filter_var($real, FILTER_VALIDATE_IP)) {
            return $real;
        }
    }
    return $peer;
}

/** HTTPS as the visitor sees it. A forwarded scheme is believed only from a trusted proxy. */
function is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    return request_via_trusted_proxy() && strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

/** Salted, non-reversible IP fingerprint. Raw IPs are never stored. */
function ip_hash(): string
{
    return hash_hmac('sha256', client_ip(), pamsika_config()['app']['hash_salt'] ?? '');
}

/**
 * Fixed-window rate limit backed by the database.
 * Returns false when the caller has used up its allowance for this window.
 * $perIp: count per visitor address (anonymous actions). Pass false for limits that are already
 * scoped to an account, an email or the whole site, so changing address doesn't reset them.
 */
function rate_limit(string $action, int $max, int $windowSeconds, bool $perIp = true): bool
{
    // Tests and local development can raise every allowance at once.
    $max *= max(1, (int)(pamsika_config()['security']['rate_limit_scale'] ?? 1));
    $pdo = db();
    $window = (int)floor(time() / $windowSeconds);
    $key = substr(hash('sha256', $action . '|' . ($perIp ? ip_hash() : 'all') . '|' . $window), 0, 40);
    $expires = gmdate('Y-m-d H:i:s', ($window + 1) * $windowSeconds);

    $sql = is_sqlite()
        ? 'INSERT INTO rate_limits (bucket, hits, expires_at) VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET hits = hits + 1'
        : 'INSERT INTO rate_limits (bucket, hits, expires_at) VALUES (?, 1, ?) ON DUPLICATE KEY UPDATE hits = hits + 1';
    $pdo->prepare($sql)->execute([$key, $expires]);

    $stmt = $pdo->prepare('SELECT hits FROM rate_limits WHERE bucket = ?');
    $stmt->execute([$key]);
    $hits = (int)$stmt->fetchColumn();

    // Opportunistic cleanup so the table stays small without a cron job.
    if (random_int(1, 50) === 1) {
        $pdo->prepare('DELETE FROM rate_limits WHERE expires_at < ?')->execute([now_utc()]);
    }

    return $hits <= $max;
}

function audit(string $event, array $detail = []): void
{
    try {
        db()->prepare('INSERT INTO audit_log (created_at, event, ip_hash, detail) VALUES (?, ?, ?, ?)')
            ->execute([now_utc(), substr($event, 0, 64), ip_hash(), json_encode($detail, JSON_UNESCAPED_SLASHES)]);
    } catch (Throwable $e) {
        error_log('Pamsika: audit write failed: ' . $e->getMessage());
    }
}

/* ------------------------------------------------------------------------
 * Admin access
 * Admins are ordinary accounts with is_admin set (see tools/create-admin.php).
 * They sign in at /account/sign-in/ and, by default, must use a passkey.
 * --------------------------------------------------------------------- */

/** Gate for every admin endpoint. State-changing requests also need the CSRF header. */
function require_admin(): array
{
    require_once __DIR__ . '/auth.php';
    $user = session_user();
    if (!$user || ($_SESSION['stage'] ?? '') !== 'full' || !$user['is_admin'] || $user['status'] !== 'active') {
        json_response(401, ['error' => 'Please sign in with an admin account.', 'code' => 'signed_out']);
    }
    if (admin_requires_passkey() && ($_SESSION['mfa'] ?? '') !== 'passkey') {
        json_response(403, ['error' => 'The dashboard needs a passkey sign-in. Add a passkey in your account security, then sign in with it.', 'code' => 'passkey_required']);
    }
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
        require_csrf();
    }
    return ['id' => (int)$user['id'], 'email' => $user['email'], 'name' => $user['display_name']];
}

/* ------------------------------------------------------------------------
 * Bot check (Cloudflare Turnstile)
 * Off until security.turnstile_site_key and security.turnstile_secret_key are set,
 * so the site keeps working before the keys exist.
 * --------------------------------------------------------------------- */

function turnstile_site_key(): string
{
    $sec = pamsika_config()['security'] ?? [];
    return ($sec['turnstile_secret_key'] ?? '') !== '' ? (string)($sec['turnstile_site_key'] ?? '') : '';
}

/**
 * Refuses the request unless its Turnstile token checks out (when Turnstile is switched on).
 * With $allowMissing, a request that sends no token at all is not refused here; the function
 * returns false instead so the caller can apply a tighter limit (sign-in uses this so nobody is
 * locked out when the check cannot load in their browser). A token that fails is always refused.
 * Returns true when the check passed, is switched off, or Cloudflare could not be reached.
 */
function require_turnstile(array $input, string $action, bool $allowMissing = false): bool
{
    $secret = (string)(pamsika_config()['security']['turnstile_secret_key'] ?? '');
    if ($secret === '' || turnstile_site_key() === '') {
        return true;
    }
    $token = is_string($input['turnstile'] ?? null) ? $input['turnstile'] : '';
    $refuse = static function () use ($action): never {
        audit('turnstile_failed', ['action' => $action]);
        json_response(403, ['error' => 'Please complete the security check above the button, then try again.', 'code' => 'turnstile']);
    };
    if ($token === '' && $allowMissing) {
        return false;
    }
    if ($token === '' || strlen($token) > 2048) {
        $refuse();
    }
    if (!function_exists('curl_init')) {
        error_log('Pamsika: Turnstile is configured but curl is missing');
        return true;
    }
    $ch = curl_init('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query(['secret' => $secret, 'response' => $token, 'remoteip' => client_ip()])]);
    $raw = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    $result = is_string($raw) ? json_decode($raw, true) : null;
    if (!is_array($result) || $code >= 500) {
        // Cloudflare could not be reached: let people through rather than block every sign-up.
        error_log('Pamsika: Turnstile check unavailable (HTTP ' . $code . ')');
        return true;
    }
    if (empty($result['success'])) {
        $refuse();
    }
    return true;
}
