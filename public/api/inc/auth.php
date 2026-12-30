<?php
/**
 * Accounts and sign-in for creators, organisations and admins.
 *
 * Every account needs a password AND a second factor: an authenticator-app code,
 * a passkey, or (once each) a recovery code. A session moves through two stages:
 *   'password' — the password was right; only second-factor endpoints are open.
 *   'full'     — signed in. Admin endpoints additionally need a passkey sign-in.
 * Sessions carry the account's session_version, so "sign out everywhere" is one
 * UPDATE. TOTP secrets are encrypted at rest with app.secret_key.
 */

declare(strict_types=1);

require_once __DIR__ . '/mailer.php';

const TERMS_VERSION = '2026-12-draft';
const PASSWORD_MIN = 12;
const TOTP_PERIOD = 30;
const RECOVERY_CODE_COUNT = 10;
const ACCOUNT_STATUSES = ['active', 'suspended', 'banned'];

/* ------------------------------------------------------------------------
 * Session
 * --------------------------------------------------------------------- */

/** One session cookie for the whole site. Lax so links from emails keep the visitor signed in. */
function start_user_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name(is_https() ? '__Host-pamsika' : 'pamsika');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', '43200');
    session_start();
    // Idle timeout: 12 hours.
    if (isset($_SESSION['seen']) && time() - (int)$_SESSION['seen'] > 43200) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['seen'] = time();
}

function user_csrf_token(): string
{
    start_user_session();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

/** Every account write checks Origin and the CSRF header. */
function require_csrf(): void
{
    require_same_origin();
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($sent) || !hash_equals(user_csrf_token(), $sent)) {
        json_response(403, ['error' => 'Your session expired. Refresh the page and try again.']);
    }
}

function find_user(int $id): ?array
{
    $stmt = db()->prepare('SELECT * FROM users WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function find_user_by_email(string $email): ?array
{
    $stmt = db()->prepare('SELECT * FROM users WHERE email = ?');
    $stmt->execute([strtolower(trim($email))]);
    $row = $stmt->fetch();
    return $row ?: null;
}

/** The session's account, if the session is still valid for it (status and session version). */
function session_user(): ?array
{
    start_user_session();
    $uid = (int)($_SESSION['uid'] ?? 0);
    if ($uid === 0) {
        return null;
    }
    $user = find_user($uid);
    if (!$user || (int)$user['session_version'] !== (int)($_SESSION['sv'] ?? -1) || $user['status'] === 'banned') {
        end_user_session();
        return null;
    }
    return $user;
}

/** After the password: the account may only finish two-factor sign-in or set it up. */
function begin_password_stage(array $user): void
{
    start_user_session();
    session_regenerate_id(true);
    $_SESSION['uid'] = (int)$user['id'];
    $_SESSION['sv'] = (int)$user['session_version'];
    $_SESSION['stage'] = 'password';
    $_SESSION['mfa'] = null;
    $_SESSION['at'] = time();
    unset($_SESSION['csrf'], $_SESSION['totp_pending'], $_SESSION['webauthn'], $_SESSION['reauth_at']);
}

/** Second factor passed: the session is fully signed in. */
function complete_sign_in(array $user, string $method): void
{
    session_regenerate_id(true);
    $_SESSION['stage'] = 'full';
    $_SESSION['mfa'] = $method;
    $_SESSION['at'] = time();
    unset($_SESSION['csrf'], $_SESSION['webauthn'], $_SESSION['reauth_at']);
    db()->prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?')->execute([now_utc(), now_utc(), $user['id']]);
    note_device($user);
    // A harmless hint so static pages can say "Your account" instead of "Sign in". Holds no identity.
    setcookie('pm_in', '1', ['expires' => 0, 'path' => '/', 'secure' => is_https(), 'httponly' => false, 'samesite' => 'Lax']);
    // Admins see the real site while Coming soon / Maintenance is on, straight after signing in.
    if (!empty($user['is_admin'])) {
        require_once __DIR__ . '/site-mode.php';
        try {
            give_site_pass(site_pass_key());
        } catch (Throwable $e) {
            error_log('Pamsika: could not give the admin a site pass: ' . $e->getMessage());
        }
    }
    audit('account_sign_in', ['user' => (int)$user['id'], 'method' => $method]);
}

function end_user_session(): void
{
    start_user_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Lax']);
    }
    if (isset($_COOKIE['pm_in'])) {
        setcookie('pm_in', '', ['expires' => time() - 3600, 'path' => '/', 'secure' => is_https(), 'httponly' => false, 'samesite' => 'Lax']);
    }
    session_destroy();
}

/** Gate for account endpoints. $stage 'password' also admits a half-signed-in session. */
function require_account(string $stage = 'full'): array
{
    $user = session_user();
    if (!$user) {
        json_response(401, ['error' => 'Please sign in.', 'code' => 'signed_out']);
    }
    if ($stage === 'full' && ($_SESSION['stage'] ?? '') !== 'full') {
        json_response(401, ['error' => 'Finish two-step sign-in first.', 'code' => 'second_factor']);
    }
    if ($user['status'] === 'suspended' && $stage === 'full' && ($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
        json_response(403, ['error' => 'This account is suspended. You can still read your account, but not change it.', 'code' => 'suspended']);
    }
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
        require_csrf();
    }
    return $user;
}

/** What the browser is told about the signed-in account. Never secrets. */
function public_account(array $user): array
{
    $stmt = db()->prepare('SELECT COUNT(*) FROM user_passkeys WHERE user_id = ?');
    $stmt->execute([$user['id']]);
    $passkeys = (int)$stmt->fetchColumn();
    $stmt = db()->prepare('SELECT COUNT(*) FROM user_recovery_codes WHERE user_id = ? AND used_at IS NULL');
    $stmt->execute([$user['id']]);
    return [
        'id' => (int)$user['id'],
        'email' => $user['email'],
        'name' => $user['display_name'],
        'roles' => array_values(array_filter([
            $user['is_creator'] ? 'creator' : null,
            $user['is_org'] ? 'organisation' : null,
            $user['is_admin'] ? 'admin' : null,
        ])),
        'status' => $user['status'],
        'emailVerified' => $user['email_verified_at'] !== null,
        'totp' => $user['totp_enabled_at'] !== null,
        'passkeys' => $passkeys,
        'recoveryCodesLeft' => (int)$stmt->fetchColumn(),
        'hasSecondFactor' => has_second_factor($user),
    ];
}

function has_second_factor(array $user): bool
{
    if ($user['totp_enabled_at'] !== null) {
        return true;
    }
    $stmt = db()->prepare('SELECT 1 FROM user_passkeys WHERE user_id = ? LIMIT 1');
    $stmt->execute([$user['id']]);
    return (bool)$stmt->fetchColumn();
}

/** Admins need a passkey sign-in, unless the private config relaxes it (tests, first set-up). */
function admin_requires_passkey(): bool
{
    return (bool)(pamsika_config()['security']['admin_requires_passkey'] ?? true);
}

/* ------------------------------------------------------------------------
 * Passwords
 * --------------------------------------------------------------------- */

/** Returns an error message, or null when the password is acceptable. */
function password_problem(string $password, string $email = ''): ?string
{
    if (mb_strlen($password, 'UTF-8') < PASSWORD_MIN) {
        return 'Use at least ' . PASSWORD_MIN . ' characters. A short sentence works well.';
    }
    if (mb_strlen($password, 'UTF-8') > 200) {
        return 'Keep your password under 200 characters.';
    }
    $lower = strtolower($password);
    $local = strtolower(strstr($email, '@', true) ?: '');
    if (($local !== '' && strlen($local) > 3 && str_contains($lower, $local)) || str_contains($lower, 'pamsika') || preg_match('/^(.)\1+$/', $password)) {
        return 'Choose a password that does not contain your email or the site name.';
    }
    if (password_is_breached($password)) {
        return 'This password has appeared in a data breach elsewhere. Choose a different one.';
    }
    return null;
}

/**
 * Have I Been Pwned range check: only the first 5 characters of the SHA-1 leave
 * the server (k-anonymity). Skipped when disabled or when the service is down.
 */
function password_is_breached(string $password): bool
{
    if (!(pamsika_config()['security']['check_breached_passwords'] ?? true) || !function_exists('curl_init')) {
        return false;
    }
    $sha = strtoupper(sha1($password));
    $ch = curl_init('https://api.pwnedpasswords.com/range/' . substr($sha, 0, 5));
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 4, CURLOPT_HTTPHEADER => ['Add-Padding: true', 'User-Agent: website-password-check']]);
    $body = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if (!is_string($body) || $code !== 200) {
        return false;
    }
    foreach (explode("\n", $body) as $line) {
        [$suffix, $count] = array_pad(explode(':', trim($line)), 2, '0');
        if ($suffix === substr($sha, 5) && (int)$count > 0) {
            return true;
        }
    }
    return false;
}

/* ------------------------------------------------------------------------
 * Secrets at rest
 * --------------------------------------------------------------------- */

function secret_key(): string
{
    $hex = pamsika_config()['app']['secret_key'] ?? '';
    $key = is_string($hex) && strlen($hex) === 64 ? hex2bin($hex) : false;
    if ($key === false) {
        error_log('Pamsika: app.secret_key is missing or not 64 hex characters');
        json_response(503, ['error' => 'Sign-in is not configured yet. Please try again later.']);
    }
    return $key;
}

function seal(string $plain): string
{
    $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
    return base64_encode($nonce . sodium_crypto_secretbox($plain, $nonce, secret_key()));
}

function unseal(string $sealed): ?string
{
    $raw = base64_decode($sealed, true);
    if ($raw === false || strlen($raw) <= SODIUM_CRYPTO_SECRETBOX_NONCEBYTES) {
        return null;
    }
    $plain = sodium_crypto_secretbox_open(substr($raw, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES), substr($raw, 0, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES), secret_key());
    return $plain === false ? null : $plain;
}

/* ------------------------------------------------------------------------
 * Authenticator-app codes (RFC 6238, SHA-1, 6 digits, 30 seconds)
 * --------------------------------------------------------------------- */

function base32_encode(string $bin): string
{
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bits = '';
    foreach (str_split($bin) as $c) {
        $bits .= str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT);
    }
    $out = '';
    foreach (str_split($bits, 5) as $chunk) {
        $out .= $alphabet[bindec(str_pad($chunk, 5, '0'))];
    }
    return $out;
}

function base32_decode(string $b32): string
{
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bits = '';
    foreach (str_split(strtoupper(preg_replace('/[^A-Za-z2-7]/', '', $b32) ?? '')) as $c) {
        $bits .= str_pad(decbin(strpos($alphabet, $c)), 5, '0', STR_PAD_LEFT);
    }
    $out = '';
    foreach (str_split($bits, 8) as $byte) {
        if (strlen($byte) === 8) {
            $out .= chr(bindec($byte));
        }
    }
    return $out;
}

function totp_code(string $secret, int $step, int $digits = 6): string
{
    $hash = hash_hmac('sha1', pack('J', $step), $secret, true);
    $offset = ord($hash[19]) & 0x0f;
    $value = ((ord($hash[$offset]) & 0x7f) << 24) | (ord($hash[$offset + 1]) << 16) | (ord($hash[$offset + 2]) << 8) | ord($hash[$offset + 3]);
    return str_pad((string)($value % (10 ** $digits)), $digits, '0', STR_PAD_LEFT);
}

/** Returns the accepted time step, or null. Allows one step of clock drift each way. */
function totp_match(string $secret, string $code, int $lastStep = 0, ?int $now = null): ?int
{
    $code = preg_replace('/\D/', '', $code) ?? '';
    if (strlen($code) !== 6) {
        return null;
    }
    $step = intdiv($now ?? time(), TOTP_PERIOD);
    foreach ([0, -1, 1] as $drift) {
        $s = $step + $drift;
        if ($s > $lastStep && hash_equals(totp_code($secret, $s), $code)) {
            return $s;
        }
    }
    return null;
}

function totp_uri(string $secretB32, string $email): string
{
    $issuer = 'Pamsika';
    return 'otpauth://totp/' . rawurlencode($issuer . ':' . $email) . '?secret=' . $secretB32 . '&issuer=' . rawurlencode($issuer) . '&period=30&digits=6';
}

/** Checks a code against the account's enabled secret and records the step so it can't be reused. */
function verify_account_totp(array $user, string $code): bool
{
    if ($user['totp_secret'] === null || $user['totp_enabled_at'] === null) {
        return false;
    }
    $secret = unseal($user['totp_secret']);
    $step = $secret === null ? null : totp_match($secret, $code, (int)$user['totp_last_step']);
    if ($step === null) {
        return false;
    }
    $upd = db()->prepare('UPDATE users SET totp_last_step = ? WHERE id = ? AND totp_last_step < ?');
    $upd->execute([$step, $user['id'], $step]);
    return $upd->rowCount() === 1;
}

/* ------------------------------------------------------------------------
 * Recovery codes
 * --------------------------------------------------------------------- */

function recovery_hash(string $code): string
{
    $normal = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $code) ?? '');
    return hash_hmac('sha256', $normal, pamsika_config()['app']['hash_salt'] ?? '');
}

/** Replaces the account's recovery codes and returns the new ones (shown once). */
function issue_recovery_codes(int $userId): array
{
    $pdo = db();
    $pdo->prepare('DELETE FROM user_recovery_codes WHERE user_id = ?')->execute([$userId]);
    $ins = $pdo->prepare('INSERT INTO user_recovery_codes (user_id, code_hash, created_at) VALUES (?, ?, ?)');
    $codes = [];
    for ($i = 0; $i < RECOVERY_CODE_COUNT; $i++) {
        $raw = base32_encode(random_bytes(7)); // 12 characters
        $code = substr($raw, 0, 4) . '-' . substr($raw, 4, 4) . '-' . substr($raw, 8, 4);
        $ins->execute([$userId, recovery_hash($code), now_utc()]);
        $codes[] = $code;
    }
    return $codes;
}

function use_recovery_code(int $userId, string $code): bool
{
    $stmt = db()->prepare('UPDATE user_recovery_codes SET used_at = ? WHERE user_id = ? AND code_hash = ? AND used_at IS NULL');
    $stmt->execute([now_utc(), $userId, recovery_hash($code)]);
    return $stmt->rowCount() === 1;
}

/* ------------------------------------------------------------------------
 * One-time email links
 * --------------------------------------------------------------------- */

function issue_token(int $userId, string $purpose, int $ttlSeconds): string
{
    $token = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    db()->prepare('DELETE FROM auth_tokens WHERE user_id = ? AND purpose = ? AND used_at IS NULL')->execute([$userId, $purpose]);
    db()->prepare('INSERT INTO auth_tokens (token_hash, user_id, purpose, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
        ->execute([hash('sha256', $token), $userId, $purpose, gmdate('Y-m-d H:i:s', time() + $ttlSeconds), now_utc()]);
    return $token;
}

/** Spends a token; returns its account id, or null when unknown, used or expired. */
function consume_token(string $token, string $purpose): ?int
{
    $hash = hash('sha256', $token);
    $stmt = db()->prepare('SELECT user_id, expires_at FROM auth_tokens WHERE token_hash = ? AND purpose = ? AND used_at IS NULL');
    $stmt->execute([$hash, $purpose]);
    $row = $stmt->fetch();
    if (!$row || $row['expires_at'] < now_utc()) {
        return null;
    }
    $upd = db()->prepare('UPDATE auth_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL');
    $upd->execute([now_utc(), $hash]);
    return $upd->rowCount() === 1 ? (int)$row['user_id'] : null;
}

function site_url(string $path = '/'): string
{
    return rtrim(pamsika_config()['app']['url'] ?? '', '/') . $path;
}

function send_verification_email(array $user): void
{
    $token = issue_token((int)$user['id'], 'verify_email', 3 * 86400);
    send_mail($user['email'], 'Confirm your email for Pamsika', implode("\r\n", [
        "Hello {$user['display_name']},",
        '',
        'Confirm your email address to finish setting up your Pamsika account:',
        site_url('/account/verify/?token=' . $token),
        '',
        'The link works once and expires in 3 days. If you did not create an account, ignore this email.',
    ]));
}

/* ------------------------------------------------------------------------
 * New-device alerts
 * --------------------------------------------------------------------- */

function device_label(): string
{
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    $os = match (true) {
        str_contains($ua, 'Android') => 'Android', str_contains($ua, 'iPhone') || str_contains($ua, 'iPad') => 'iPhone or iPad',
        str_contains($ua, 'Windows') => 'Windows', str_contains($ua, 'Mac OS') => 'Mac', str_contains($ua, 'Linux') => 'Linux', default => 'an unknown device',
    };
    $browser = match (true) {
        str_contains($ua, 'Edg/') => 'Edge', str_contains($ua, 'OPR/') => 'Opera', str_contains($ua, 'SamsungBrowser') => 'Samsung Internet',
        str_contains($ua, 'Firefox/') => 'Firefox', str_contains($ua, 'Chrome/') => 'Chrome', str_contains($ua, 'Safari/') => 'Safari', default => 'a browser',
    };
    return "{$browser} on {$os}";
}

/** A long-lived random cookie marks a device; only its HMAC is stored. Unknown device: email the owner. */
function note_device(array $user): void
{
    $id = $_COOKIE['pamsika_device'] ?? '';
    if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/', $id)) {
        $id = bin2hex(random_bytes(16));
        setcookie('pamsika_device', $id, ['expires' => time() + 400 * 86400, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
    }
    $hash = hash_hmac('sha256', $id, pamsika_config()['app']['hash_salt'] ?? '');
    $stmt = db()->prepare('SELECT 1 FROM user_devices WHERE user_id = ? AND device_hash = ?');
    $stmt->execute([$user['id'], $hash]);
    if ($stmt->fetchColumn()) {
        db()->prepare('UPDATE user_devices SET last_seen = ? WHERE user_id = ? AND device_hash = ?')->execute([now_utc(), $user['id'], $hash]);
        return;
    }
    $label = device_label();
    $known = db()->prepare('SELECT COUNT(*) FROM user_devices WHERE user_id = ?');
    $known->execute([$user['id']]);
    $first = (int)$known->fetchColumn() === 0;
    db()->prepare('INSERT INTO user_devices (user_id, device_hash, label, first_seen, last_seen) VALUES (?, ?, ?, ?, ?)')->execute([$user['id'], $hash, $label, now_utc(), now_utc()]);
    if (!$first) {
        send_mail($user['email'], 'New sign-in to your Pamsika account', implode("\r\n", [
            "Hello {$user['display_name']},",
            '',
            "Your Pamsika account was just signed in from {$label} (" . gmdate('j M Y, H:i') . ' UTC).',
            '',
            'If this was you, there is nothing to do. If it was not, change your password and sign out of every device here:',
            site_url('/account/security/'),
        ]));
    }
}
