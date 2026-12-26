<?php
/** GET /api/admin/session.php — the signed-in admin, plus the CSRF token for writes. */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_method('GET');
$admin = require_admin();
json_response(200, ['signedIn' => true, 'email' => $admin['email'], 'name' => $admin['name'], 'csrf' => user_csrf_token()]);
