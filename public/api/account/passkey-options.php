<?php
/** POST /api/account/passkey-options.php — {mode:"register"|"login"} returns WebAuthn options. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$in = read_json_body(500);
$mode = ($in['mode'] ?? '') === 'register' ? 'register' : 'login';
$user = $mode === 'register' ? require_enrolment_or_full() : require_account('password');
if ($mode === 'register') {
    require_recent_password($user);
}
$wa = webauthn();
$stmt = db()->prepare('SELECT credential_id FROM user_passkeys WHERE user_id = ?');
$stmt->execute([$user['id']]);
$ids = array_map(static fn($r) => b64url_decode($r['credential_id']), $stmt->fetchAll());
if ($mode === 'register') {
    $args = $wa->getCreateArgs(hash('sha256', 'pamsika-user-' . $user['id'], true), $user['email'], $user['display_name'], 120, true, true, null, $ids);
} else {
    if (!$ids) {
        json_response(409, ['error' => 'This account has no passkey yet. Use your authenticator app.']);
    }
    $args = $wa->getGetArgs($ids, 120, true, true, true, true, true, true);
}
$_SESSION['webauthn'] = ['mode' => $mode, 'challenge' => $wa->getChallenge()->getBinaryString(), 'at' => time()];
json_response(200, ['options' => $args]);
