<?php
/**
 * GET  /api/business/profile.php — your business details (empty until saved).
 * POST /api/business/profile.php — {name, sector, location, website, about} saves them.
 * Saving also marks the account as an organisation, so creators can add hiring later.
 */
declare(strict_types=1);
require __DIR__ . '/../creator/_common.php';
require_once __DIR__ . '/../inc/business.php';
require_method('GET', 'POST');
$user = require_creator_account(false);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    json_response(200, ['business' => business_payload($user, find_business((int)$user['id']))]);
}

$in = read_json_body();
$errors = [];
$text = static function (string $key, int $max, string $label) use ($in, &$errors): string {
    $v = is_string($in[$key] ?? null) ? trim(str_replace("\r\n", "\n", $in[$key])) : '';
    if (mb_strlen($v, 'UTF-8') > $max) {
        $errors[$key] = "Keep the {$label} under {$max} characters.";
    }
    return $v;
};
$name = $text('name', 120, 'business name');
$location = $text('location', 80, 'location');
$about = $text('about', 1500, 'description');
if ($name === '') {
    $errors['name'] = 'Add the name creators will know you by.';
}
$sector = is_string($in['sector'] ?? null) && in_array($in['sector'], BUSINESS_SECTORS, true) ? $in['sector'] : '';
$website = '';
if (is_string($in['website'] ?? null) && trim($in['website']) !== '') {
    $website = clean_links([$in['website']])[0] ?? '';
    if (is_contact_link($in['website'])) {
        $errors['website'] = 'Use your website, not a WhatsApp, Telegram, phone or email link. Creators message you on Pamsika.';
    } elseif ($website === '') {
        $errors['website'] = 'Enter a web address like chisomojuices.mw, or leave it empty.';
    }
}
require_once __DIR__ . '/../inc/detection.php';
$scan = scan_text($name . "\n" . $about . "\n" . $location);
if ($scan['contact']) {
    $errors['about'] = 'Remove phone numbers, emails and chat links. Creators reply to you on Pamsika.';
}
if ($scan['score'] > 0) {
    record_signal((int)$user['id'], 'business_profile', (int)$user['id'], $scan, $name . ' — ' . $about);
}
if ($errors) {
    json_response(422, ['error' => 'Check the highlighted fields.', 'errors' => $errors]);
}

$now = now_utc();
$args = [$name, $sector, $location, $website, $about, $now];
if (find_business((int)$user['id'])) {
    db()->prepare('UPDATE org_profiles SET name = ?, sector = ?, location = ?, website = ?, about = ?, updated_at = ? WHERE user_id = ?')->execute([...$args, $user['id']]);
} else {
    db()->prepare('INSERT INTO org_profiles (name, sector, location, website, about, updated_at, created_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')->execute([...$args, $now, $user['id']]);
}
db()->prepare('UPDATE users SET is_org = 1, updated_at = ? WHERE id = ?')->execute([$now, $user['id']]);
audit('business_profile_saved', ['user' => (int)$user['id']]);
json_response(200, ['business' => business_payload(find_user((int)$user['id']), find_business((int)$user['id']))]);
