<?php
/** GET /api/account/session.php — who is signed in (and how far), plus the CSRF token. */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET');
json_response(200, session_payload(session_user()));
