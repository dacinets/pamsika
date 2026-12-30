<?php
/**
 * POST /api/account/password.php
 *   {action:"forgot", email}            — emails a reset link (always answers the same way)
 *   {action:"reset", token, password}   — sets a new password and signs out every device
 *   {action:"change", password, next}   — signed in: change it after re-entering the current one
 * A reset never skips the second step: the next sign-in still asks for it.
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
require_same_origin();
$in = read_json_body(2000);
$action = (string)($in['action'] ?? '');

if ($action === 'forgot') {
    if (!rate_limit('password_forgot', 20, 3600)) {
        json_response(429, ['error' => 'Too many requests. Try again in an hour.']);
    }
    require_turnstile($in, 'password_forgot');
    $user = find_user_by_email((string)($in['email'] ?? ''));
    if ($user && $user['status'] !== 'banned') {
        $token = issue_token((int)$user['id'], 'reset_password', 3600);
        send_mail($user['email'], 'Reset your Pamsika password', "Hello {$user['display_name']},\r\n\r\nUse this link within an hour to choose a new password:\r\n" . site_url('/account/reset/?token=' . $token) . "\r\n\r\nYou will still need your authenticator app or passkey to sign in. If you did not ask for this, ignore this email.");
        audit('account_reset_requested', ['user' => (int)$user['id']]);
    }
    json_response(200, ['sent' => true]);
}

if ($action === 'reset') {
    if (!rate_limit('password_reset', 30, 3600)) {
        json_response(429, ['error' => 'Too many attempts. Try again in an hour.']);
    }
    $token = (string)($in['token'] ?? '');
    $password = is_string($in['password'] ?? null) ? $in['password'] : '';
    // Check the password before spending the token, so a weak choice doesn't burn the link.
    $peek = db()->prepare('SELECT u.email FROM auth_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ? AND t.purpose = ? AND t.used_at IS NULL');
    $peek->execute([hash('sha256', $token), 'reset_password']);
    $email = (string)($peek->fetchColumn() ?: '');
    if ($email !== '' && ($problem = password_problem($password, $email))) {
        json_response(422, ['error' => $problem, 'errors' => ['password' => $problem]]);
    }
    $uid = consume_token($token, 'reset_password');
    if ($uid === null) {
        json_response(410, ['error' => 'This reset link has expired or was already used. Ask for a new one.']);
    }
    db()->prepare('UPDATE users SET password_hash = ?, session_version = session_version + 1, updated_at = ? WHERE id = ?')->execute([password_hash($password, PASSWORD_DEFAULT), now_utc(), $uid]);
    audit('account_password_reset', ['user' => $uid]);
    json_response(200, ['reset' => true]);
}

if ($action === 'change') {
    $user = require_account();
    require_password_again($user, $in);
    $next = is_string($in['next'] ?? null) ? $in['next'] : '';
    if ($problem = password_problem($next, $user['email'])) {
        json_response(422, ['error' => $problem, 'errors' => ['next' => $problem]]);
    }
    db()->prepare('UPDATE users SET password_hash = ?, session_version = session_version + 1, updated_at = ? WHERE id = ?')->execute([password_hash($next, PASSWORD_DEFAULT), now_utc(), $user['id']]);
    $_SESSION['sv'] = (int)$user['session_version'] + 1; // keep this device signed in
    audit('account_password_changed', ['user' => (int)$user['id']]);
    send_mail($user['email'], 'Your Pamsika password was changed', "Your password was just changed and every other device was signed out.\r\n\r\nIf this was not you, reset it now: " . site_url('/account/reset/'));
    json_response(200, session_payload(find_user((int)$user['id'])));
}

json_response(400, ['error' => 'Unknown request.']);
