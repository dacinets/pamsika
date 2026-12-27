<?php
/**
 * GET  /api/market/jobs.php?mine=1 — the briefs you posted, with proposal counts.
 * GET  /api/market/jobs.php?id=N  — one brief; its owner also gets the proposals, a creator gets their own.
 * POST {title, description, discipline, budgetType, budgetMin, budgetMax, location, remote, deadline, orgName} — posts a brief.
 * POST {action:'update'|'close'|'reopen', id, …} — the owner edits or closes it.
 * Brief text is scanned like messages: contact details in a brief are not allowed.
 * While brief review is on (Admin > Moderation), a new or edited brief waits as 'pending' until an admin approves it.
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET', 'POST');
$user = require_market_account();
$uid = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['id'])) {
        $job = find_job((int)$_GET['id']);
        if (!$job || (in_array($job['status'], JOB_PRIVATE_STATUSES, true) && (int)$job['client_id'] !== $uid)) {
            json_response(404, ['error' => 'That brief was not found.']);
        }
        $out = ['job' => job_public($job), 'isOwner' => (int)$job['client_id'] === $uid];
        if ($out['isOwner']) {
            $stmt = db()->prepare("SELECT p.*, u.display_name, c.handle, c.headline, c.avatar_key, t.id AS thread_id FROM proposals p JOIN users u ON u.id = p.creator_id
                LEFT JOIN creator_profiles c ON c.user_id = p.creator_id LEFT JOIN threads t ON t.job_id = p.job_id AND t.creator_id = p.creator_id
                WHERE p.job_id = ? AND p.status <> 'withdrawn' ORDER BY CASE p.status WHEN 'hired' THEN 0 WHEN 'shortlisted' THEN 1 WHEN 'submitted' THEN 2 ELSE 3 END, p.created_at");
            $stmt->execute([$job['id']]);
            $out['proposals'] = array_map(static fn($p) => ['id' => (int)$p['id'], 'creator' => ['name' => $p['display_name'], 'handle' => $p['handle'], 'headline' => $p['headline'], 'avatar' => storage_url($p['avatar_key'])],
                'coverLetter' => $p['cover_letter'], 'amount' => (int)$p['amount'], 'days' => (int)$p['days'], 'status' => $p['status'], 'threadId' => $p['thread_id'] ? (int)$p['thread_id'] : null, 'createdAt' => $p['created_at']], $stmt->fetchAll());
        } else {
            $stmt = db()->prepare('SELECT p.*, t.id AS thread_id FROM proposals p LEFT JOIN threads t ON t.job_id = p.job_id AND t.creator_id = p.creator_id WHERE p.job_id = ? AND p.creator_id = ?');
            $stmt->execute([$job['id'], $uid]);
            $p = $stmt->fetch();
            $out['myProposal'] = $p ? ['id' => (int)$p['id'], 'status' => $p['status'], 'amount' => (int)$p['amount'], 'days' => (int)$p['days'], 'threadId' => $p['thread_id'] ? (int)$p['thread_id'] : null] : null;
            $out['canPropose'] = (bool)$user['is_creator'] && find_profile($uid) !== null;
        }
        json_response(200, $out);
    }
    $stmt = db()->prepare("SELECT j.*, u.display_name AS client_name,
        (SELECT COUNT(*) FROM proposals p WHERE p.job_id = j.id AND p.status <> 'withdrawn') AS proposals,
        (SELECT COUNT(*) FROM proposals p WHERE p.job_id = j.id AND p.status = 'submitted') AS unread
        FROM jobs j JOIN users u ON u.id = j.client_id WHERE j.client_id = ? AND j.status <> 'removed' ORDER BY j.created_at DESC");
    $stmt->execute([$uid]);
    json_response(200, ['jobs' => array_map(static fn($j) => job_public($j) + ['proposals' => (int)$j['proposals'], 'newProposals' => (int)$j['unread']], $stmt->fetchAll()), 'disciplines' => MARKET_SERVICES]);
}

$in = read_json_body(40000);
$action = (string)($in['action'] ?? 'create');

if ($action === 'close' || $action === 'reopen') {
    $job = find_job((int)($in['id'] ?? 0));
    if (!$job || (int)$job['client_id'] !== $uid || $job['status'] === 'removed') {
        json_response(404, ['error' => 'That brief was not found.']);
    }
    // Only a live brief can be closed, and only a closed one reopened: a brief waiting for review stays waiting.
    if ($job['status'] !== ($action === 'close' ? 'open' : 'closed')) {
        json_response(409, ['error' => $job['status'] === 'pending' ? 'This brief is still waiting for approval.' : 'That brief cannot be changed that way.']);
    }
    db()->prepare('UPDATE jobs SET status = ?, updated_at = ? WHERE id = ?')->execute([$action === 'close' ? 'closed' : 'open', now_utc(), $job['id']]);
    json_response(200, ['job' => job_public(find_job((int)$job['id']))]);
}

// Create or update: same field rules.
$errors = [];
$text = static function (string $key, int $max, bool $required, string $label) use ($in, &$errors): string {
    $v = is_string($in[$key] ?? null) ? trim(str_replace("\r\n", "\n", $in[$key])) : '';
    if ($required && $v === '') {
        $errors[$key] = "Add {$label}.";
    } elseif (mb_strlen($v, 'UTF-8') > $max) {
        $errors[$key] = "Keep {$label} under {$max} characters.";
    }
    return $v;
};
$title = $text('title', 140, true, 'a title');
$description = $text('description', 8000, true, 'a description');
$orgName = $text('orgName', 120, false, 'the organisation name');
$location = $text('location', 80, false, 'the location');
if ($description !== '' && mb_strlen($description, 'UTF-8') < 60) {
    $errors['description'] = 'Say a bit more: what you need, who it is for and what you will receive. At least 60 characters.';
}
$discipline = (string)($in['discipline'] ?? '');
if (!in_array($discipline, MARKET_SERVICES, true)) {
    $errors['discipline'] = 'Choose a discipline.';
}
$budgetType = ($in['budgetType'] ?? 'fixed') === 'hourly' ? 'hourly' : 'fixed';
$num = static fn($v) => is_numeric($v) && (int)$v > 0 ? min((int)$v, 2_000_000_000) : null;
$min = $num($in['budgetMin'] ?? null);
$max = $num($in['budgetMax'] ?? null);
if ($min && $max && $min > $max) {
    [$min, $max] = [$max, $min];
}
$deadline = is_string($in['deadline'] ?? null) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $in['deadline']) ? $in['deadline'] : null;
if ($deadline && $deadline < gmdate('Y-m-d')) {
    $errors['deadline'] = 'Choose a date in the future.';
}
$scan = scan_text($title . "\n" . $description . "\n" . $orgName);
if ($scan['contact']) {
    $errors['description'] = 'Remove phone numbers, emails and chat links. Creators reply through Pamsika, which keeps both sides protected.';
}
if (in_array('asks for a fee up front', $scan['reasons'], true)) {
    // Creators never pay to apply. Fake briefs that ask for a "registration fee" are the most common job-board scam.
    $errors['description'] = 'Creators never pay to apply or to start work on Pamsika. Remove any fee or deposit asked of the creator.';
}
if ($errors) {
    if ($scan['score'] > 0) {
        record_signal($uid, 'job', null, $scan, $title . ' — ' . $description);
    }
    json_response(422, ['error' => 'Check the highlighted fields.', 'errors' => $errors]);
}
$now = now_utc();
$review = jobs_need_review();
$args = [$orgName, $title, $description, $discipline, $budgetType, $min, $max, $location, !empty($in['remote']) ? 1 : 0, $deadline, $now];
if ($action === 'update') {
    $job = find_job((int)($in['id'] ?? 0));
    if (!$job || (int)$job['client_id'] !== $uid || $job['status'] === 'removed') {
        json_response(404, ['error' => 'That brief was not found.']);
    }
    // An edit to a live or sent-back brief goes back for review, so approved text can't be swapped afterwards.
    $status = $job['status'];
    if ($review && in_array($status, ['open', 'declined', 'pending'], true)) {
        $status = 'pending';
    } elseif ($status === 'declined') {
        $status = 'open';
    }
    db()->prepare('UPDATE jobs SET org_name = ?, title = ?, description = ?, discipline = ?, budget_type = ?, budget_min = ?, budget_max = ?, location = ?, remote = ?, deadline = ?, updated_at = ?, status = ? WHERE id = ?')->execute([...$args, $status, $job['id']]);
    $id = (int)$job['id'];
    if ($status === 'pending' && $job['status'] !== 'pending') {
        notify_admins_new_work();
    }
} else {
    if (!rate_limit('job_post_' . $uid, 10, 86400, false)) {
        json_response(429, ['error' => 'You have posted a lot of briefs today. Try again tomorrow.']);
    }
    db()->prepare('INSERT INTO jobs (org_name, title, description, discipline, budget_type, budget_min, budget_max, location, remote, deadline, updated_at, client_id, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([...$args, $uid, $review ? 'pending' : 'open', $now]);
    $id = (int)db()->lastInsertId();
    db()->prepare('UPDATE users SET is_org = 1, updated_at = ? WHERE id = ?')->execute([$now, $uid]);
    audit('job_posted', ['user' => $uid, 'job' => $id, 'review' => $review]);
    if ($review) {
        notify_admins_new_work();
    }
}
if ($scan['score'] > 0) {
    record_signal($uid, 'job', $id, $scan, $title . ' — ' . $description);
}
json_response($action === 'update' ? 200 : 201, ['job' => job_public(find_job($id))]);
