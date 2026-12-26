<?php
/**
 * GET  /api/admin/moderation.php?status=pending — work samples to review, with their creator.
 * POST {id, decision: approve|reject|remove, note} — decides one sample and emails the creator.
 * POST {profile: userId, visibility: visible|hidden, note} — hides or restores a whole profile.
 */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/auth.php';
require_once __DIR__ . '/../inc/creators.php';
require_method('GET', 'POST');
$admin = require_admin();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $status = in_array($_GET['status'] ?? '', WORK_STATUSES, true) ? $_GET['status'] : 'pending';
    $stmt = db()->prepare("SELECT w.*, u.display_name, u.email, u.email_verified_at, u.status AS account_status, p.handle, p.visibility
        FROM work_items w JOIN users u ON u.id = w.user_id LEFT JOIN creator_profiles p ON p.user_id = w.user_id
        WHERE w.status = ? ORDER BY w.created_at " . ($status === 'pending' ? 'ASC' : 'DESC') . ' LIMIT 100');
    $stmt->execute([$status]);
    $items = array_map(static fn($w) => work_row_public($w, true) + [
        'creator' => ['id' => (int)$w['user_id'], 'name' => $w['display_name'], 'email' => $w['email'], 'handle' => $w['handle'], 'verified' => $w['email_verified_at'] !== null, 'account' => $w['account_status'], 'visibility' => $w['visibility']],
        'rights' => (bool)$w['rights_confirmed'],
        'reviewedAt' => $w['reviewed_at'],
    ], $stmt->fetchAll());
    $counts = [];
    foreach (db()->query('SELECT status, COUNT(*) AS n FROM work_items GROUP BY status')->fetchAll() as $r) {
        $counts[$r['status']] = (int)$r['n'];
    }
    json_response(200, ['items' => $items, 'counts' => $counts, 'status' => $status]);
}

$in = read_json_body();
$note = mb_substr(trim(is_string($in['note'] ?? null) ? $in['note'] : ''), 0, 500, 'UTF-8');
$now = now_utc();

if (isset($in['profile'])) {
    $visibility = ($in['visibility'] ?? '') === 'hidden' ? 'hidden' : 'visible';
    $stmt = db()->prepare('UPDATE creator_profiles SET visibility = ?, moderation_note = ?, updated_at = ? WHERE user_id = ?');
    $stmt->execute([$visibility, $note ?: null, $now, (int)$in['profile']]);
    audit('profile_' . $visibility, ['by' => $admin['id'], 'user' => (int)$in['profile']]);
    json_response(200, ['ok' => true]);
}

$decision = (string)($in['decision'] ?? '');
$map = ['approve' => 'approved', 'reject' => 'rejected', 'remove' => 'removed'];
if (!isset($map[$decision])) {
    json_response(400, ['error' => 'Choose approve, reject or remove.']);
}
if ($decision !== 'approve' && $note === '') {
    json_response(422, ['error' => 'Tell the creator why, so they can fix it.', 'errors' => ['note' => 'Add a short reason.']]);
}
$stmt = db()->prepare('SELECT w.*, u.email, u.display_name, p.handle FROM work_items w JOIN users u ON u.id = w.user_id LEFT JOIN creator_profiles p ON p.user_id = w.user_id WHERE w.id = ?');
$stmt->execute([(int)($in['id'] ?? 0)]);
$w = $stmt->fetch();
if (!$w) {
    json_response(404, ['error' => 'That sample was not found.']);
}
if ($decision === 'remove') {
    storage_delete($w['file_key']);
    storage_delete($w['thumb_key']);
}
db()->prepare('UPDATE work_items SET status = ?, moderation_note = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?' . ($decision === 'remove' ? ', file_key = NULL, thumb_key = NULL' : '') . ' WHERE id = ?')
    ->execute([$map[$decision], $note ?: null, $admin['id'], $now, $now, $w['id']]);
audit('work_' . $map[$decision], ['by' => $admin['id'], 'work' => (int)$w['id'], 'user' => (int)$w['user_id']]);

$first = explode(' ', $w['display_name'])[0];
if ($decision === 'approve') {
    $where = $w['handle'] ? site_url('/creators/' . $w['handle'] . '/') : site_url('/account/work/');
    send_mail($w['email'], "“{$w['title']}” is live on Pamsika", "Hi {$first},\n\n“{$w['title']}” has been approved and now shows on your profile and the Creators' Work wall:\n{$where}\n\nThe Pamsika team\n");
} else {
    send_mail($w['email'], "About “{$w['title']}” on Pamsika", "Hi {$first},\n\nWe could not publish “{$w['title']}”" . ($decision === 'remove' ? ' and have taken it down' : '') . ".\n\nWhy: {$note}\n\n" . ($decision === 'reject' ? "You can edit it or upload a new version here: " . site_url('/account/work/') . "\n\n" : '') . "If you have questions, reply to this email.\n\nThe Pamsika team\n");
}
json_response(200, ['ok' => true]);
