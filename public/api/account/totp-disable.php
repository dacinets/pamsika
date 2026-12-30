<?php
/** POST /api/account/totp-disable.php — {password}; only allowed while a passkey remains as a second factor. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_account();
$in = read_json_body(1000);
require_password_again($user, $in);
if (public_account($user)['passkeys'] === 0) {
    json_response(409, ['error' => 'Add a passkey first. Every account needs at least one second step.']);
}
db()->prepare('UPDATE users SET totp_secret = NULL, totp_enabled_at = NULL, updated_at = ? WHERE id = ?')->execute([now_utc(), $user['id']]);
audit('account_totp_disabled', ['user' => (int)$user['id']]);
alert_second_factor_change($user, 'The authenticator app was turned off');
json_response(200, session_payload(find_user((int)$user['id'])));
