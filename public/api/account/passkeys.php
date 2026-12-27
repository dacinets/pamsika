<?php
/** GET lists the account's passkeys; POST {id, password} removes one (never the last second step). */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET', 'POST');
$user = require_account();
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = read_json_body(1000);
    require_password_again($user, $in);
    $acct = public_account($user);
    if ($acct['passkeys'] <= 1 && !$acct['totp']) {
        json_response(409, ['error' => 'Set up an authenticator app first. Every account needs at least one second step.']);
    }
    db()->prepare('DELETE FROM user_passkeys WHERE id = ? AND user_id = ?')->execute([(int)($in['id'] ?? 0), $user['id']]);
    audit('account_passkey_removed', ['user' => (int)$user['id']]);
    alert_second_factor_change($user, 'A passkey was removed');
}
$stmt = db()->prepare('SELECT id, label, created_at, last_used_at FROM user_passkeys WHERE user_id = ? ORDER BY created_at');
$stmt->execute([$user['id']]);
$devices = db()->prepare('SELECT label, first_seen, last_seen FROM user_devices WHERE user_id = ? ORDER BY last_seen DESC LIMIT 20');
$devices->execute([$user['id']]);
json_response(200, ['passkeys' => $stmt->fetchAll(), 'devices' => $devices->fetchAll()]);
