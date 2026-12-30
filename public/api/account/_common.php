<?php
/** Shared start for every /api/account endpoint. */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/auth.php';

/** Signed in fully, or half signed in on an account that has no second factor yet (enrolment). */
function require_enrolment_or_full(): array
{
    $user = require_account('password');
    if (($_SESSION['stage'] ?? '') !== 'full' && has_second_factor($user)) {
        json_response(401, ['error' => 'Finish two-step sign-in first.', 'code' => 'second_factor']);
    }
    return $user;
}

/** Re-check the password before a sensitive change. */
function require_password_again(array $user, array $input): void
{
    $password = is_string($input['password'] ?? null) ? $input['password'] : '';
    if (!rate_limit('reauth_' . $user['id'], 8, 900, false) || !password_verify($password, $user['password_hash'])) {
        audit('account_reauth_failed', ['user' => (int)$user['id']]);
        json_response(403, ['error' => 'That password is not right.', 'code' => 'password']);
    }
}

/**
 * Changing or adding a second step on an account that already has one needs the password
 * again within the last 5 minutes (see reauth.php), so a stolen session can't lock the owner out.
 */
function require_recent_password(array $user): void
{
    if (($_SESSION['stage'] ?? '') === 'full' && has_second_factor($user) && time() - (int)($_SESSION['reauth_at'] ?? 0) > 300) {
        json_response(403, ['error' => 'Enter your password again to change how you sign in.', 'code' => 'reauth']);
    }
}

/** Tell the owner by email whenever the way they sign in changes. */
function alert_second_factor_change(array $user, string $what): void
{
    send_mail($user['email'], 'Your Pamsika sign-in settings changed', "Hello {$user['display_name']},\r\n\r\n{$what} on your Pamsika account just now, from " . device_label() . ".\r\n\r\nIf this was you, there is nothing to do. If it was not, reset your password and sign out of every device here:\r\n" . site_url('/account/security/'));
}

function session_payload(?array $user): array
{
    if (!$user) {
        return ['signedIn' => false, 'csrf' => user_csrf_token()];
    }
    return [
        'signedIn' => ($_SESSION['stage'] ?? '') === 'full',
        'stage' => $_SESSION['stage'] ?? 'password',
        'mfa' => $_SESSION['mfa'] ?? null,
        'account' => public_account($user),
        'adminNeedsPasskey' => (bool)$user['is_admin'] && admin_requires_passkey() && ($_SESSION['mfa'] ?? '') !== 'passkey',
        'csrf' => user_csrf_token(),
    ];
}

/** lbuchs/WebAuthn configured for this site's domain. */
function webauthn(): \lbuchs\WebAuthn\WebAuthn
{
    spl_autoload_register(static function (string $class): void {
        $prefix = 'lbuchs\\WebAuthn\\';
        if (str_starts_with($class, $prefix)) {
            $file = __DIR__ . '/../inc/lib/webauthn/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
            if (is_file($file)) {
                require $file;
            }
        }
    });
    $host = parse_url(pamsika_config()['app']['url'] ?? '', PHP_URL_HOST) ?: 'localhost';
    return new \lbuchs\WebAuthn\WebAuthn('Pamsika', $host, ['none', 'packed', 'apple', 'android-key', 'android-safetynet', 'tpm', 'fido-u2f'], true);
}

function b64url_decode(string $v): string
{
    $raw = base64_decode(strtr($v, '-_', '+/') . str_repeat('=', (4 - strlen($v) % 4) % 4), true);
    if ($raw === false) {
        json_response(400, ['error' => 'The passkey response was not readable. Try again.']);
    }
    return $raw;
}

function b64url_encode(string $raw): string
{
    return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
}
