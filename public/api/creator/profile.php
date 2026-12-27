<?php
/**
 * GET  /api/creator/profile.php — your creator profile (or a suggested start).
 * POST /api/creator/profile.php — {handle, headline, bio, location, disciplines[], links[], available} saves it.
 * Saving also marks the account as a creator.
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET', 'POST');
$user = require_creator_account(false);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    json_response(200, ['profile' => profile_payload($user, find_profile((int)$user['id']))]);
}

$in = read_json_body();
$errors = [];
$handle = strtolower(trim(is_string($in['handle'] ?? null) ? $in['handle'] : ''));
if ($problem = handle_problem($handle, (int)$user['id'])) {
    $errors['handle'] = $problem;
}
$text = static function (string $key, int $max, string $label) use ($in, &$errors): string {
    $v = is_string($in[$key] ?? null) ? trim(str_replace("\r\n", "\n", $in[$key])) : '';
    if (mb_strlen($v, 'UTF-8') > $max) {
        $errors[$key] = "Keep your {$label} under {$max} characters.";
    }
    return $v;
};
$headline = $text('headline', 120, 'headline');
$bio = $text('bio', 2000, 'bio');
$location = $text('location', 80, 'location');
if ($headline === '') {
    $errors['headline'] = 'Add a short line about what you do.';
}
$disciplines = array_values(array_intersect(MARKET_SERVICES, is_array($in['disciplines'] ?? null) ? $in['disciplines'] : []));
if (!$disciplines) {
    $errors['disciplines'] = 'Choose at least one discipline.';
} elseif (count($disciplines) > 4) {
    $errors['disciplines'] = 'Choose up to four disciplines. Pick the ones you want to be hired for most.';
}
$links = clean_links($in['links'] ?? []);
foreach (is_array($in['links'] ?? null) ? array_slice($in['links'], 0, 5) : [] as $item) {
    $url = is_array($item) ? (string)($item['url'] ?? '') : (string)$item;
    if (trim($url) !== '' && is_contact_link($url)) {
        $errors['links'] = 'Remove WhatsApp, Telegram, phone and email links. Clients message you on Pamsika; link to your work instead.';
        break;
    }
}
require_once __DIR__ . '/../inc/detection.php';
$scan = scan_text($headline . "\n" . $bio . "\n" . $location);
if ($scan['contact']) {
    $errors['bio'] = 'Remove phone numbers, emails and chat links. Clients reach you through Pamsika.';
}
if ($scan['score'] > 0) {
    record_signal((int)$user['id'], 'profile', (int)$user['id'], $scan, $headline . ' — ' . $bio);
}
if ($errors) {
    json_response(422, ['error' => 'Check the highlighted fields.', 'errors' => $errors]);
}

$now = now_utc();
$existing = find_profile((int)$user['id']);
$args = [$handle, $headline, $bio, $location, json_encode($disciplines, JSON_UNESCAPED_UNICODE), json_encode($links, JSON_UNESCAPED_SLASHES), !empty($in['available']) ? 1 : 0, $now];
if ($existing) {
    db()->prepare('UPDATE creator_profiles SET handle = ?, headline = ?, bio = ?, location = ?, disciplines = ?, links = ?, available = ?, updated_at = ? WHERE user_id = ?')
        ->execute([...$args, $user['id']]);
} else {
    db()->prepare('INSERT INTO creator_profiles (handle, headline, bio, location, disciplines, links, available, updated_at, created_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([...$args, $now, $user['id']]);
}
db()->prepare('UPDATE users SET is_creator = 1, updated_at = ? WHERE id = ?')->execute([$now, $user['id']]);
audit('creator_profile_saved', ['user' => (int)$user['id'], 'handle' => $handle]);
json_response(200, ['profile' => profile_payload(find_user((int)$user['id']), find_profile((int)$user['id']))]);
