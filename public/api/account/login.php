<?php
/** POST /api/account/login.php — checks the password; the second factor comes next. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
require_same_origin();

$in = read_json_body(2000);
$email = strtolower(trim(is_string($in['email'] ?? null) ? $in['email'] : ''));
$password = is_string($in['password'] ?? null) ? $in['password'] : '';

if (!rate_limit('login', 60, 900) || !rate_limit('login_' . hash('sha256', $email), 20, 900, false)) {
    audit('account_login_locked');
    json_response(429, ['error' => 'Too many sign-in attempts. Wait 15 minutes and try again.']);
}
// Bot check. If someone's browser could not load it (blocked script, Cloudflare down), they can
// still sign in, but only a few tries per 15 minutes, so the admin is never locked out by it.
if (!require_turnstile($in, 'login', true) && !rate_limit('login_no_check', 5, 900)) {
    audit('turnstile_failed', ['action' => 'login', 'missing' => true]);
    json_response(403, ['error' => 'Please complete the security check above the button, then try again.', 'code' => 'turnstile']);
}
$user = find_user_by_email($email);
// Verify against a dummy hash when the email is unknown so timing does not reveal accounts.
$valid = password_verify($password, $user['password_hash'] ?? '$2y$10$O2BiVlcUBAhYwJu/k9FdZu6yDMZGMf/bEssLq0YJE1Z6.58PMtwpW') && $user !== null;
if (!$valid) {
    audit('account_login_failed');
    json_response(401, ['error' => 'That email and password do not match.']);
}
if ($user['status'] === 'banned') {
    audit('account_login_banned', ['user' => (int)$user['id']]);
    json_response(403, ['error' => 'This account has been closed for breaking the Pamsika terms. If you think this is a mistake, reply to the email we sent you.', 'code' => 'banned']);
}
if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
}
begin_password_stage($user);
json_response(200, session_payload($user) + ['next' => has_second_factor($user) ? 'verify' : 'enrol']);
