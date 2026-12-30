<?php
/**
 * GET  /api/market/proposals.php — your proposals as a creator.
 * POST {jobId, coverLetter, amount, days} — sends a proposal; it opens a conversation with the client.
 * POST {action:'withdraw', id} — the creator withdraws it.
 * POST {action:'shortlist'|'decline', id} — the client sorts proposals.
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET', 'POST');
$user = require_market_account();
$uid = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = db()->prepare("SELECT p.*, j.title, j.status AS job_status, j.org_name, u.display_name AS client_name, t.id AS thread_id FROM proposals p JOIN jobs j ON j.id = p.job_id JOIN users u ON u.id = j.client_id
        LEFT JOIN threads t ON t.job_id = p.job_id AND t.creator_id = p.creator_id WHERE p.creator_id = ? ORDER BY p.updated_at DESC");
    $stmt->execute([$uid]);
    json_response(200, ['proposals' => array_map(static fn($p) => ['id' => (int)$p['id'], 'jobId' => (int)$p['job_id'], 'jobTitle' => $p['title'], 'jobStatus' => $p['job_status'], 'client' => $p['org_name'] ?: $p['client_name'],
        'amount' => (int)$p['amount'], 'days' => (int)$p['days'], 'status' => $p['status'], 'threadId' => $p['thread_id'] ? (int)$p['thread_id'] : null, 'createdAt' => $p['created_at']], $stmt->fetchAll())]);
}

$in = read_json_body(20000);
$action = (string)($in['action'] ?? 'create');

if (in_array($action, ['withdraw', 'shortlist', 'decline'], true)) {
    $stmt = db()->prepare('SELECT p.*, j.client_id, j.title FROM proposals p JOIN jobs j ON j.id = p.job_id WHERE p.id = ?');
    $stmt->execute([(int)($in['id'] ?? 0)]);
    $p = $stmt->fetch();
    $mine = $p && ($action === 'withdraw' ? (int)$p['creator_id'] === $uid : (int)$p['client_id'] === $uid);
    if (!$mine || $p['status'] === 'hired') {
        json_response(404, ['error' => 'That proposal was not found.']);
    }
    $status = ['withdraw' => 'withdrawn', 'shortlist' => 'shortlisted', 'decline' => 'declined'][$action];
    db()->prepare('UPDATE proposals SET status = ?, updated_at = ? WHERE id = ?')->execute([$status, now_utc(), $p['id']]);
    if ($action === 'decline' || $action === 'withdraw') {
        $tid = thread_for_job((int)$p['job_id'], (int)$p['client_id'], (int)$p['creator_id']);
        post_message($tid, $uid, $action === 'decline' ? 'The client has decided not to go ahead with this proposal.' : 'The creator withdrew this proposal.', 'event');
    }
    json_response(200, ['ok' => true, 'status' => $status]);
}

// New proposal
if (!$user['is_creator'] || !find_profile($uid)) {
    json_response(409, ['error' => 'Set up your creator page before sending proposals.', 'code' => 'no_profile']);
}
$job = find_job((int)($in['jobId'] ?? 0));
if (!$job || $job['status'] !== 'open') {
    json_response(404, ['error' => 'This brief is no longer open.']);
}
if ((int)$job['client_id'] === $uid) {
    json_response(409, ['error' => 'You cannot send a proposal to your own brief.']);
}
$errors = [];
$letter = is_string($in['coverLetter'] ?? null) ? trim($in['coverLetter']) : '';
if (mb_strlen($letter, 'UTF-8') < 80) {
    $errors['coverLetter'] = 'Tell the client how you would take on this brief. At least 80 characters.';
} elseif (mb_strlen($letter, 'UTF-8') > 5000) {
    $errors['coverLetter'] = 'Keep it under 5000 characters.';
}
$amount = is_numeric($in['amount'] ?? null) ? (int)$in['amount'] : 0;
$days = is_numeric($in['days'] ?? null) ? (int)$in['days'] : 0;
if ($amount < 1000 || $amount > 2_000_000_000) {
    $errors['amount'] = 'Enter your price in Malawi kwacha.';
}
if ($days < 1 || $days > 365) {
    $errors['days'] = 'Enter how many days you need, from 1 to 365.';
}
$scan = scan_text($letter);
if ($scan['contact']) {
    $errors['coverLetter'] = 'Remove phone numbers, emails and chat links. The client replies to you here on Pamsika.';
}
if ($errors) {
    if ($scan['score'] > 0) {
        record_signal($uid, 'proposal', null, $scan, $letter);
    }
    json_response(422, ['error' => 'Check the highlighted fields.', 'errors' => $errors]);
}
if (!rate_limit('proposal_' . $uid, 30, 86400, false)) {
    json_response(429, ['error' => 'You have sent a lot of proposals today. Try again tomorrow.']);
}
$exists = db()->prepare('SELECT id, status FROM proposals WHERE job_id = ? AND creator_id = ?');
$exists->execute([$job['id'], $uid]);
if ($row = $exists->fetch()) {
    if ($row['status'] !== 'withdrawn') {
        json_response(409, ['error' => 'You already sent a proposal for this brief.']);
    }
    db()->prepare("UPDATE proposals SET cover_letter = ?, amount = ?, days = ?, status = 'submitted', updated_at = ? WHERE id = ?")->execute([$letter, $amount, $days, now_utc(), $row['id']]);
    $pid = (int)$row['id'];
} else {
    $now = now_utc();
    db()->prepare("INSERT INTO proposals (job_id, creator_id, cover_letter, amount, days, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'submitted', ?, ?)")->execute([$job['id'], $uid, $letter, $amount, $days, $now, $now]);
    $pid = (int)db()->lastInsertId();
}
$tid = thread_for_job((int)$job['id'], (int)$job['client_id'], $uid);
post_message($tid, $uid, "Proposal: " . format_money($amount) . " · {$days} day" . ($days === 1 ? '' : 's') . "\n\n" . $letter, 'proposal');
if ($scan['score'] > 0) {
    record_signal($uid, 'proposal', $pid, $scan, $letter);
}
$t = db()->prepare('SELECT * FROM threads WHERE id = ?');
$t->execute([$tid]);
notify_thread($t->fetch(), $uid, "New proposal for “{$job['title']}”", "{$user['display_name']} sent a proposal for “{$job['title']}”: " . format_money($amount) . " in {$days} days.");
json_response(201, ['proposalId' => $pid, 'threadId' => $tid]);
