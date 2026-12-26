<?php
/** POST /api/account/recovery-codes.php — {password}; replaces all recovery codes and shows the new ones once. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_account();
require_password_again($user, read_json_body(1000));
$codes = issue_recovery_codes((int)$user['id']);
audit('account_recovery_reissued', ['user' => (int)$user['id']]);
json_response(200, ['recoveryCodes' => $codes] + session_payload($user));
