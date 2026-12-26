<?php
/** POST /api/account/passkey-login.php — {id, clientDataJSON, authenticatorData, signature} as the second step. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_account('password');
$state = $_SESSION['webauthn'] ?? null;
unset($_SESSION['webauthn']);
if (!is_array($state) || $state['mode'] !== 'login' || time() - (int)$state['at'] > 180) {
    json_response(409, ['error' => 'That took too long. Try the passkey again.']);
}
$in = read_json_body(20000);
$credentialId = b64url_encode(b64url_decode((string)($in['id'] ?? '')));
$stmt = db()->prepare('SELECT * FROM user_passkeys WHERE user_id = ? AND credential_id = ?');
$stmt->execute([$user['id'], $credentialId]);
$key = $stmt->fetch();
if (!$key) {
    json_response(401, ['error' => 'That passkey is not linked to this account.']);
}
try {
    $wa = webauthn();
    $wa->processGet(b64url_decode((string)($in['clientDataJSON'] ?? '')), b64url_decode((string)($in['authenticatorData'] ?? '')), b64url_decode((string)($in['signature'] ?? '')), $key['public_key'], $state['challenge'], (int)$key['sign_count'] ?: null, true);
} catch (Throwable $e) {
    audit('account_passkey_failed', ['user' => (int)$user['id'], 'reason' => substr($e->getMessage(), 0, 120)]);
    json_response(401, ['error' => 'The passkey could not be checked. Try again.']);
}
db()->prepare('UPDATE user_passkeys SET sign_count = ?, last_used_at = ? WHERE id = ?')->execute([(int)($wa->getSignatureCounter() ?? 0), now_utc(), $key['id']]);
complete_sign_in($user, 'passkey');
json_response(200, session_payload(find_user((int)$user['id'])));
