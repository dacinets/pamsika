<?php
/** POST /api/business/logo.php — multipart {file} sets your business logo (shown whole, never cropped). */
declare(strict_types=1);
require __DIR__ . '/../creator/_common.php';
require_once __DIR__ . '/../inc/business.php';
require_method('POST');
$user = require_creator_account();
$b = find_business((int)$user['id']);
if (!$b) {
    json_response(409, ['error' => 'Save your business details first, then add a logo.']);
}
if (!rate_limit('logo_' . $user['id'], 10, 3600, false)) {
    json_response(429, ['error' => 'Too many logo changes. Try again in an hour.']);
}
$f = uploaded_file('file', 5 * 1024 * 1024);
$img = process_image($f['tmp_name'], 640, 320, 160, 80);
if (!$img['ok']) {
    json_response(422, ['error' => $img['error']]);
}
$key = new_storage_key('logos', 'webp');
if (!storage_put($key, $img['full'], 'image/webp')) {
    json_response(503, ['error' => 'We could not save the logo. Try again in a few minutes.']);
}
storage_delete($b['logo_key']);
db()->prepare('UPDATE org_profiles SET logo_key = ?, updated_at = ? WHERE user_id = ?')->execute([$key, now_utc(), $user['id']]);
audit('photo_changed', ['user' => (int)$user['id'], 'kind' => 'logo', 'key' => $key]);
notify_admins_new_work();
json_response(200, ['logo' => storage_url($key)]);
