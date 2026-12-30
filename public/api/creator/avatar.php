<?php
/** POST /api/creator/avatar.php — multipart {file} sets your profile photo (square-cropped by the page). */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
$user = require_creator_account();
$profile = find_profile((int)$user['id']);
if (!$profile) {
    json_response(409, ['error' => 'Save your profile first, then add a photo.']);
}
if (!rate_limit('avatar_' . $user['id'], 10, 3600, false)) {
    json_response(429, ['error' => 'Too many photo changes. Try again in an hour.']);
}
$f = uploaded_file('file', 8 * 1024 * 1024);
$img = process_image($f['tmp_name'], 640, 640);
if (!$img['ok']) {
    json_response(422, ['error' => $img['error']]);
}
$key = new_storage_key('avatars', 'webp');
if (!storage_put($key, $img['full'], 'image/webp')) {
    json_response(503, ['error' => 'We could not save the photo. Try again in a few minutes.']);
}
storage_delete($profile['avatar_key']);
db()->prepare('UPDATE creator_profiles SET avatar_key = ?, updated_at = ? WHERE user_id = ?')->execute([$key, now_utc(), $user['id']]);
audit('photo_changed', ['user' => (int)$user['id'], 'kind' => 'avatar', 'key' => $key]);
notify_admins_new_work();
json_response(200, ['avatar' => storage_url($key)]);
