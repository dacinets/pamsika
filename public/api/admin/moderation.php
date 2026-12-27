<?php
/**
 * GET  /api/admin/moderation.php?status=pending — work samples to review, with their creator.
 * POST {id, decision: approve|reject|remove, note} — decides one sample and emails the creator.
 * POST {profile: userId, visibility: visible|hidden, note} — hides or restores a whole profile.
 * POST {job: jobId, decision: approve|decline, note} — publishes a waiting brief or sends it back.
 * POST {jobsReview: bool} — the switch for holding new briefs until they are approved.
 */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/auth.php';
require_once __DIR__ . '/../inc/creators.php';
require_once __DIR__ . '/../inc/market.php';
require_once __DIR__ . '/../inc/payments.php';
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
    // Profile photos and business logos go live at once; the newest still in use are listed here to check.
    $photos = [];
    $seen = [];
    foreach (db()->query("SELECT created_at, detail FROM audit_log WHERE event = 'photo_changed' ORDER BY id DESC LIMIT 200")->fetchAll() as $row) {
        $d = json_decode((string)$row['detail'], true) ?: [];
        $uid = (int)($d['user'] ?? 0);
        $kind = ($d['kind'] ?? '') === 'logo' ? 'logo' : 'avatar';
        if (!$uid || isset($seen[$kind . $uid])) {
            continue;
        }
        $seen[$kind . $uid] = true;
        $q = $kind === 'logo'
            ? db()->prepare('SELECT o.logo_key AS k, o.name AS label, u.display_name, u.email FROM org_profiles o JOIN users u ON u.id = o.user_id WHERE o.user_id = ?')
            : db()->prepare('SELECT p.avatar_key AS k, p.handle AS label, u.display_name, u.email FROM creator_profiles p JOIN users u ON u.id = p.user_id WHERE p.user_id = ?');
        $q->execute([$uid]);
        $cur = $q->fetch();
        if (!$cur || $cur['k'] === null || $cur['k'] !== ($d['key'] ?? null)) {
            continue; // replaced or removed since
        }
        $photos[] = ['userId' => $uid, 'kind' => $kind, 'src' => storage_url($cur['k']), 'name' => $cur['display_name'], 'label' => $cur['label'], 'email' => $cur['email'], 'at' => $row['created_at']];
        if (count($photos) >= 40) {
            break;
        }
    }
    // Briefs waiting for approval, oldest first.
    $jobs = array_map(static fn($j) => job_public($j) + [
        'owner' => ['id' => (int)$j['client_id'], 'name' => $j['client_name'], 'email' => $j['email'], 'verified' => $j['email_verified_at'] !== null, 'account' => $j['account_status']],
        'updatedAt' => $j['updated_at'],
    ], db()->query("SELECT j.*, u.display_name AS client_name, u.email, u.email_verified_at, u.status AS account_status FROM jobs j JOIN users u ON u.id = j.client_id WHERE j.status = 'pending' ORDER BY j.updated_at ASC LIMIT 100")->fetchAll());
    json_response(200, ['items' => $items, 'counts' => $counts, 'status' => $status, 'photos' => $photos, 'jobs' => $jobs, 'jobsReview' => jobs_need_review()]);
}

$in = read_json_body();
$note = mb_substr(trim(is_string($in['note'] ?? null) ? $in['note'] : ''), 0, 500, 'UTF-8');
$now = now_utc();

if (array_key_exists('jobsReview', $in)) {
    // The switch for holding new briefs until someone approves them. Turning it off doesn't publish briefs already waiting.
    $on = !empty($in['jobsReview']);
    set_setting('jobs_review', $on ? '1' : '0', (int)$admin['id']);
    audit('jobs_review_' . ($on ? 'on' : 'off'), ['by' => $admin['id']]);
    json_response(200, ['ok' => true, 'jobsReview' => $on]);
}

if (isset($in['job'])) {
    // Approve a waiting brief, or send it back to its owner with a reason.
    $decision = (string)($in['decision'] ?? '');
    if (!in_array($decision, ['approve', 'decline'], true)) {
        json_response(400, ['error' => 'Choose approve or send back.']);
    }
    if ($decision === 'decline' && $note === '') {
        json_response(422, ['error' => 'Tell them why, so they can fix the brief.', 'errors' => ['note' => 'Add a short reason.']]);
    }
    $q = db()->prepare("SELECT j.*, u.email, u.display_name FROM jobs j JOIN users u ON u.id = j.client_id WHERE j.id = ? AND j.status = 'pending'");
    $q->execute([(int)$in['job']]);
    $j = $q->fetch();
    if (!$j) {
        json_response(404, ['error' => 'That brief is no longer waiting for review.']);
    }
    db()->prepare('UPDATE jobs SET status = ?, updated_at = ? WHERE id = ?')->execute([$decision === 'approve' ? 'open' : 'declined', $now, $j['id']]);
    audit('job_' . ($decision === 'approve' ? 'approved' : 'declined'), ['by' => $admin['id'], 'job' => (int)$j['id'], 'user' => (int)$j['client_id'], 'note' => $note]);
    $first = explode(' ', $j['display_name'])[0];
    if ($decision === 'approve') {
        send_mail($j['email'], "“{$j['title']}” is live on Pamsika", "Hi {$first},\n\nYour brief “{$j['title']}” has been approved and creators can now send proposals:\n" . site_url('/briefs/' . (int)$j['id'] . '/') . "\n\nWe'll email you when proposals arrive.\n\nThe Pamsika team\n");
    } else {
        send_mail($j['email'], "About your brief “{$j['title']}” on Pamsika", "Hi {$first},\n\nWe could not publish your brief “{$j['title']}” yet.\n\nWhy: {$note}\n\nYou can edit it and send it again here: " . site_url('/account/briefs/new/?id=' . (int)$j['id']) . "\n\nIf you have questions, reply to this email.\n\nThe Pamsika team\n");
    }
    json_response(200, ['ok' => true]);
}

if (isset($in['profile'])) {
    $visibility = ($in['visibility'] ?? '') === 'hidden' ? 'hidden' : 'visible';
    $stmt = db()->prepare('UPDATE creator_profiles SET visibility = ?, moderation_note = ?, updated_at = ? WHERE user_id = ?');
    $stmt->execute([$visibility, $note ?: null, $now, (int)$in['profile']]);
    audit('profile_' . $visibility, ['by' => $admin['id'], 'user' => (int)$in['profile']]);
    json_response(200, ['ok' => true]);
}

if (isset($in['photo'])) {
    // Take down a profile photo or business logo, and tell its owner why.
    $uid = (int)$in['photo'];
    $kind = ($in['kind'] ?? '') === 'logo' ? 'logo' : 'avatar';
    if ($note === '') {
        json_response(422, ['error' => 'Tell them why, so they can upload a better one.', 'errors' => ['note' => 'Add a short reason.']]);
    }
    [$table, $col] = $kind === 'logo' ? ['org_profiles', 'logo_key'] : ['creator_profiles', 'avatar_key'];
    $q = db()->prepare("SELECT t.{$col} AS k, u.email, u.display_name FROM {$table} t JOIN users u ON u.id = t.user_id WHERE t.user_id = ?");
    $q->execute([$uid]);
    $row = $q->fetch();
    if (!$row || $row['k'] === null) {
        json_response(404, ['error' => 'That picture is already gone.']);
    }
    storage_delete($row['k']);
    db()->prepare("UPDATE {$table} SET {$col} = NULL, updated_at = ? WHERE user_id = ?")->execute([$now, $uid]);
    audit('photo_removed', ['by' => $admin['id'], 'user' => $uid, 'kind' => $kind]);
    $what = $kind === 'logo' ? 'business logo' : 'profile photo';
    send_mail($row['email'], "Your {$what} on Pamsika", 'Hi ' . explode(' ', $row['display_name'])[0] . ",\n\nWe took down your {$what}.\n\nWhy: {$note}\n\nYou can upload a new one from your account: " . site_url($kind === 'logo' ? '/account/business/' : '/account/profile/') . "\n\nThe Pamsika team\n");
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
