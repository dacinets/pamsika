<?php
/** POST /api/account/passkey-register.php — {clientDataJSON, attestationObject, label} saves a new passkey. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_enrolment_or_full();
require_recent_password($user);
$state = $_SESSION['webauthn'] ?? null;
unset($_SESSION['webauthn']);
if (!is_array($state) || $state['mode'] !== 'register' || time() - (int)$state['at'] > 180) {
    json_response(409, ['error' => 'That took too long. Start adding the passkey again.']);
}
$in = read_json_body(20000);
try {
    $data = webauthn()->processCreate(b64url_decode((string)($in['clientDataJSON'] ?? '')), b64url_decode((string)($in['attestationObject'] ?? '')), $state['challenge'], true, true, false);
} catch (Throwable $e) {
    audit('account_passkey_register_failed', ['user' => (int)$user['id'], 'reason' => substr($e->getMessage(), 0, 120)]);
    json_response(422, ['error' => 'Your device could not create a passkey. Try again, or use an authenticator app.']);
}
$label = trim(is_string($in['label'] ?? null) ? mb_substr($in['label'], 0, 80, 'UTF-8') : '') ?: device_label();
db()->prepare('INSERT INTO user_passkeys (user_id, credential_id, public_key, sign_count, label, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    ->execute([$user['id'], b64url_encode($data->credentialId), $data->credentialPublicKey, (int)($data->signatureCounter ?? 0), $label, now_utc()]);
audit('account_passkey_added', ['user' => (int)$user['id']]);
if (($_SESSION['stage'] ?? '') === 'full') {
    alert_second_factor_change($user, "A passkey ({$label}) was added");
    // The device just proved it holds this passkey (and the password was re-checked above),
    // so an admin can open the dashboard now instead of signing out and in again.
    $_SESSION['mfa'] = 'passkey';
}
$result = [];
if (($_SESSION['stage'] ?? '') !== 'full') {
    // A passkey as the account's first second step: give recovery codes too.
    $result['recoveryCodes'] = issue_recovery_codes((int)$user['id']);
    complete_sign_in($user, 'passkey');
}
json_response(200, $result + session_payload(find_user((int)$user['id'])));
