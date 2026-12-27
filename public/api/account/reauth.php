<?php
/** POST /api/account/reauth.php — {password}; confirms it is still the owner before a sign-in change (valid 5 minutes). */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_account();
require_password_again($user, read_json_body(1000));
$_SESSION['reauth_at'] = time();
json_response(200, ['ok' => true]);
