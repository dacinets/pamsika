<?php
/** POST /api/admin/logout.php — signs the admin out of the site. */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_method('POST');
require_admin();
end_user_session();
json_response(200, ['signedIn' => false]);
