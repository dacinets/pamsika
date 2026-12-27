<?php
/** POST /api/account/second-factor.php — {code} from the authenticator app, or {recovery} code. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_account('password');
if (!rate_limit('mfa_' . $user['id'], 6, 300, false)) {
    audit('account_mfa_locked', ['user' => (int)$user['id']]);
    json_response(429, ['error' => 'Too many codes tried. Wait 5 minutes and try again.']);
}
$in = read_json_body(1000);
$code = is_string($in['code'] ?? null) ? $in['code'] : '';
$recovery = is_string($in['recovery'] ?? null) ? $in['recovery'] : '';

if ($code !== '' && verify_account_totp($user, $code)) {
    complete_sign_in($user, 'totp');
} elseif ($recovery !== '' && use_recovery_code((int)$user['id'], $recovery)) {
    complete_sign_in($user, 'recovery');
    send_mail($user['email'], 'A recovery code was used on your Pamsika account', "A one-time recovery code was just used to sign in to your account from " . device_label() . ".\r\n\r\nIf this was not you, change your password now: " . site_url('/account/security/'));
} else {
    audit('account_mfa_failed', ['user' => (int)$user['id']]);
    json_response(401, ['error' => $recovery !== '' ? 'That recovery code is not valid or was already used.' : 'That code is not right. Check the time on your phone and try the newest code.']);
}
json_response(200, session_payload(find_user((int)$user['id'])));
