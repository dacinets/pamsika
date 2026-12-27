<?php
/** POST /api/account/totp-enable.php — {code} confirms the pending secret; returns recovery codes once. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_enrolment_or_full();
require_recent_password($user);
$replacing = ($_SESSION['stage'] ?? '') === 'full';
if (!rate_limit('totp_enable_' . $user['id'], 8, 300, false)) {
    json_response(429, ['error' => 'Too many codes tried. Wait 5 minutes and try again.']);
}
$pending = $_SESSION['totp_pending'] ?? '';
$in = read_json_body(500);
$step = is_string($pending) && $pending !== '' ? totp_match(base32_decode($pending), (string)($in['code'] ?? '')) : null;
if ($step === null) {
    json_response(422, ['error' => 'That code is not right. Enter the 6-digit code your app shows now.']);
}
db()->prepare('UPDATE users SET totp_secret = ?, totp_enabled_at = ?, totp_last_step = ?, updated_at = ? WHERE id = ?')
    ->execute([seal(base32_decode($pending)), now_utc(), $step, now_utc(), $user['id']]);
unset($_SESSION['totp_pending']);
$codes = issue_recovery_codes((int)$user['id']);
audit('account_totp_enabled', ['user' => (int)$user['id']]);
$user = find_user((int)$user['id']);
if (($_SESSION['stage'] ?? '') !== 'full') {
    complete_sign_in($user, 'totp');
}
if ($replacing) {
    alert_second_factor_change($user, 'An authenticator app was set up and new recovery codes were made');
}
json_response(200, ['recoveryCodes' => $codes] + session_payload($user));
