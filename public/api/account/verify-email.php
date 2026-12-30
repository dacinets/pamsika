<?php
/** POST /api/account/verify-email.php — {token} from the confirmation email; {resend:true} sends a new one. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
require_same_origin();
$in = read_json_body(500);
if (($in['resend'] ?? false) === true) {
    $user = require_account();
    if (!rate_limit('verify_resend_' . $user['id'], 3, 3600, false)) {
        json_response(429, ['error' => 'We sent a few already. Check your spam folder, or try again in an hour.']);
    }
    if ($user['email_verified_at'] === null) {
        send_verification_email($user);
    }
    json_response(200, ['sent' => true]);
}
if (!rate_limit('verify_email', 60, 3600)) {
    json_response(429, ['error' => 'Too many attempts. Try again in an hour.']);
}
$uid = consume_token((string)($in['token'] ?? ''), 'verify_email');
if ($uid === null) {
    json_response(410, ['error' => 'This link has expired or was already used. Sign in to send a new one.']);
}
db()->prepare('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?')->execute([now_utc(), now_utc(), $uid]);
audit('account_email_verified', ['user' => $uid]);
json_response(200, ['verified' => true]);
