<?php
/** POST /api/account/logout.php — {everywhere:true} also signs out every other device. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_account('password');
$in = read_json_body(200);
if (($in['everywhere'] ?? false) === true && ($_SESSION['stage'] ?? '') === 'full') {
    db()->prepare('UPDATE users SET session_version = session_version + 1, updated_at = ? WHERE id = ?')->execute([now_utc(), $user['id']]);
    audit('account_signed_out_everywhere', ['user' => (int)$user['id']]);
}
end_user_session();
json_response(200, ['signedIn' => false]);
