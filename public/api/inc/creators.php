<?php
/**
 * Creator profiles and work samples: rules shared by the account API, the admin
 * moderation queue and the server-rendered Creators' Work pages.
 */
declare(strict_types=1);
require_once __DIR__ . '/validation.php';
require_once __DIR__ . '/storage.php';

const WORK_KINDS = ['image', 'audio', 'video'];
const WORK_STATUSES = ['pending', 'approved', 'rejected', 'removed'];
const WORK_LIMIT_PER_CREATOR = 24;
const RESERVED_HANDLES = ['admin', 'api', 'account', 'accounts', 'pamsika', 'creators', 'creator', 'new', 'edit', 'jobs', 'job', 'support', 'help', 'about', 'adlab', 'market', 'work', 'login', 'signin', 'sign-in', 'signup', 'sign-up', 'settings', 'security', 'staff', 'team', 'official', 'moderator', 'null', 'undefined'];

/** A visitor-facing address: 3 to 30 lowercase letters, numbers and single hyphens. */
function handle_problem(string $handle, int $ownerId = 0): ?string
{
    if (!preg_match('/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){2,29}$/', $handle)) {
        return 'Use 3 to 30 lowercase letters, numbers or hyphens, starting with a letter or number.';
    }
    if (in_array($handle, RESERVED_HANDLES, true) || str_contains($handle, 'pamsika')) {
        return 'That address is reserved. Try another.';
    }
    $stmt = db()->prepare('SELECT user_id FROM creator_profiles WHERE handle = ?');
    $stmt->execute([$handle]);
    $owner = $stmt->fetchColumn();
    if ($owner !== false && (int)$owner !== $ownerId) {
        return 'Someone already has that address. Try another.';
    }
    return null;
}

function suggest_handle(string $name): string
{
    $base = strtolower(trim((string)preg_replace('/[^a-z0-9]+/i', '-', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name) ?: $name), '-'));
    $base = substr($base !== '' && strlen($base) >= 3 ? $base : 'creator-' . $base, 0, 24);
    $base = trim(str_replace('pamsika', 'pm', $base), '-');
    for ($i = 0; $i < 50; $i++) {
        $try = $i === 0 ? $base : $base . '-' . ($i + 1);
        if (handle_problem($try) === null) {
            return $try;
        }
    }
    return 'creator-' . bin2hex(random_bytes(3));
}

function find_profile(int $userId): ?array
{
    $stmt = db()->prepare('SELECT * FROM creator_profiles WHERE user_id = ?');
    $stmt->execute([$userId]);
    return $stmt->fetch() ?: null;
}

function json_list(?string $raw): array
{
    $v = $raw ? json_decode($raw, true) : [];
    return is_array($v) ? $v : [];
}

/** Chat and contact links, which would take the conversation (and the deal) off Pamsika. */
const BLOCKED_LINK_HOSTS = ['wa.me', 'whatsapp.com', 'whatsapp.net', 't.me', 'telegram.me', 'telegram.org', 'telegram.dog', 'm.me', 'messenger.com',
    'signal.me', 'signal.group', 'viber.com', 'vb.me', 'invite.viber.com', 'wechat.com', 'weixin.qq.com', 'line.me', 'linktr.ee', 'calendly.com', 'paypal.me'];

/** True when a link points at a chat app or contact page rather than a portfolio. */
function is_contact_link(string $url): bool
{
    if (preg_match('#^\s*(tel|mailto|sms|whatsapp|viber|tg|skype)\s*:#i', $url)) {
        return true;
    }
    $host = strtolower((string)parse_url(preg_match('#^[a-z]+://#i', $url) ? $url : 'https://' . $url, PHP_URL_HOST));
    $host = preg_replace('#^(www\.|m\.|api\.|web\.|chat\.)+#', '', $host) ?? $host;
    foreach (BLOCKED_LINK_HOSTS as $blocked) {
        if ($host === $blocked || str_ends_with($host, '.' . $blocked)) {
            return true;
        }
    }
    return false;
}

/** Links are shown as plain https links with rel=nofollow ugc. Chat links and links with user details are dropped. */
function clean_links(mixed $raw): array
{
    $out = [];
    foreach (is_array($raw) ? array_slice($raw, 0, 5) : [] as $item) {
        $url = is_array($item) ? (string)($item['url'] ?? '') : (string)$item;
        $url = trim($url);
        if ($url === '') {
            continue;
        }
        if (is_contact_link($url)) {
            continue;
        }
        if (!preg_match('#^https://#i', $url)) {
            $url = 'https://' . preg_replace('#^[a-z]+://#i', '', $url);
        }
        if (filter_var($url, FILTER_VALIDATE_URL) && strlen($url) <= 200 && parse_url($url, PHP_URL_USER) === null && !is_contact_link($url)) {
            $out[] = $url;
        }
    }
    return array_values(array_unique($out));
}

function work_row_public(array $w, bool $owner = false): array
{
    $video = $w['kind'] === 'video' ? parse_video_link((string)$w['video_url']) : null;
    $row = [
        'id' => (int)$w['id'],
        'title' => $w['title'],
        'description' => $w['description'],
        'discipline' => $w['discipline'],
        'kind' => $w['kind'],
        'client' => $w['client_credit'],
        'src' => storage_url($w['file_key']),
        'thumb' => storage_url($w['thumb_key'] ?: $w['file_key']),
        'width' => $w['width'] !== null ? (int)$w['width'] : null,
        'height' => $w['height'] !== null ? (int)$w['height'] : null,
        'video' => $video,
    ];
    if ($owner) {
        $row += ['status' => $w['status'], 'note' => $w['moderation_note'], 'createdAt' => $w['created_at']];
    }
    return $row;
}

/** A creator appears publicly only with a confirmed email, an active account and approved work. */
const PUBLIC_CREATOR_SQL = "FROM creator_profiles p JOIN users u ON u.id = p.user_id
    WHERE u.status = 'active' AND u.is_creator = 1 AND u.email_verified_at IS NOT NULL AND p.visibility = 'visible'
      AND EXISTS (SELECT 1 FROM work_items w WHERE w.user_id = p.user_id AND w.status = 'approved')";

function profile_is_public(int $userId): bool
{
    $stmt = db()->prepare('SELECT 1 ' . PUBLIC_CREATOR_SQL . ' AND p.user_id = ?');
    $stmt->execute([$userId]);
    return (bool)$stmt->fetchColumn();
}

function profile_payload(array $user, ?array $p): array
{
    return [
        'handle' => $p['handle'] ?? suggest_handle($user['display_name']),
        'saved' => $p !== null,
        'name' => $user['display_name'],
        'headline' => $p['headline'] ?? '',
        'bio' => $p['bio'] ?? '',
        'location' => $p['location'] ?? '',
        'disciplines' => json_list($p['disciplines'] ?? null),
        'links' => json_list($p['links'] ?? null),
        'avatar' => storage_url($p['avatar_key'] ?? null),
        'available' => $p ? (bool)$p['available'] : true,
        'visibility' => $p['visibility'] ?? 'visible',
        'moderationNote' => $p['moderation_note'] ?? null,
        'isPublic' => $p ? profile_is_public((int)$user['id']) : false,
        'emailVerified' => $user['email_verified_at'] !== null,
        'disciplineOptions' => MARKET_SERVICES,
    ];
}

/** Uploading and editing work needs a full sign-in, a confirmed email and an active account. */
function require_creator_account(bool $needsVerified = true): array
{
    $user = require_account('full');
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
        if ($user['status'] !== 'active') {
            json_response(403, ['error' => 'This account cannot change its profile right now.', 'code' => 'suspended']);
        }
        if ($needsVerified && $user['email_verified_at'] === null) {
            json_response(403, ['error' => 'Confirm your email first. We sent you a link when you signed up, and you can send it again from your account page.', 'code' => 'email_unverified']);
        }
    }
    return $user;
}

function notify_admins_new_work(): void
{
    // One email at most every 30 minutes, so a burst of uploads doesn't flood the inbox.
    if (!rate_limit('notify_moderation', 1, 1800, false)) {
        return;
    }
    $to = pamsika_config()['notify']['to'] ?? '';
    if ($to) {
        send_mail($to, 'New Creative Market work to review', "New briefs, work samples, profile photos or logos are waiting for review.\n\nOpen the dashboard: " . site_url('/admin/#moderation') . "\n");
    }
}
