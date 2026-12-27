<?php
/** POST /api/account/totp-begin.php — a new authenticator secret, held in the session until confirmed. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_enrolment_or_full();
require_recent_password($user);
$secret = base32_encode(random_bytes(20));
$_SESSION['totp_pending'] = $secret;
json_response(200, ['secret' => $secret, 'uri' => totp_uri($secret, $user['email'])]);
