<?php
/**
 * GET  /api/market/messages.php — your conversations, newest first, with unread counts.
 * GET  /api/market/messages.php?t=N — one conversation: messages, the brief, the contract. Marks it read.
 * POST {threadId, body} — sends a message. Contact details are hidden from the reader and the sender is told.
 * POST {action:'report', messageId, reason} — reports a message (for example, someone asking to pay outside Pamsika).
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET', 'POST');
$user = require_market_account();
$uid = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!isset($_GET['t'])) {
        $stmt = db()->prepare("SELECT t.*, j.title AS job_title, j.status AS job_status,
            CASE WHEN t.client_id = :u1 THEN cu.display_name ELSE ku.display_name END AS other_name,
            CASE WHEN t.client_id = :u2 THEN 'client' ELSE 'creator' END AS role,
            (SELECT body FROM messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_body,
            (SELECT COUNT(*) FROM messages m WHERE m.thread_id = t.id AND m.sender_id <> :u3 AND m.created_at > COALESCE(CASE WHEN t.client_id = :u4 THEN t.client_read_at ELSE t.creator_read_at END, '1970-01-01')) AS unread
            FROM threads t JOIN jobs j ON j.id = t.job_id JOIN users ku ON ku.id = t.client_id JOIN users cu ON cu.id = t.creator_id
            WHERE t.client_id = :u5 OR t.creator_id = :u6 ORDER BY t.last_message_at DESC LIMIT 200");
        $stmt->execute(array_fill_keys(array_map(static fn($i) => 'u' . $i, range(1, 6)), $uid));
        json_response(200, ['threads' => array_map(static fn($t) => ['id' => (int)$t['id'], 'jobId' => (int)$t['job_id'], 'jobTitle' => $t['job_title'], 'with' => $t['other_name'], 'role' => $t['role'],
            'last' => mb_substr((string)$t['last_body'], 0, 120, 'UTF-8'), 'lastAt' => $t['last_message_at'], 'unread' => (int)$t['unread']], $stmt->fetchAll())]);
    }
    $t = find_thread_for((int)$_GET['t'], $uid);
    $role = (int)$t['client_id'] === $uid ? 'client' : 'creator';
    $m = db()->prepare('SELECT id, sender_id, kind, body, created_at, (original IS NOT NULL) AS masked FROM messages WHERE thread_id = ? ORDER BY id');
    $m->execute([$t['id']]);
    $c = db()->prepare("SELECT * FROM contracts WHERE thread_id = ? ORDER BY id DESC LIMIT 1");
    $c->execute([$t['id']]);
    $contract = $c->fetch();
    $p = db()->prepare('SELECT id, amount, days, status FROM proposals WHERE job_id = ? AND creator_id = ?');
    $p->execute([$t['job_id'], $t['creator_id']]);
    $proposal = $p->fetch();
    $other = find_user($role === 'client' ? (int)$t['creator_id'] : (int)$t['client_id']);
    $otherProfile = $role === 'client' ? find_profile((int)$t['creator_id']) : null;
    db()->prepare("UPDATE threads SET {$role}_read_at = ? WHERE id = ?")->execute([now_utc(), $t['id']]);
    json_response(200, [
        'thread' => ['id' => (int)$t['id'], 'jobId' => (int)$t['job_id'], 'jobTitle' => $t['job_title'], 'jobStatus' => $t['job_status'], 'role' => $role,
            'with' => ['name' => $other['display_name'] ?? 'Pamsika member', 'handle' => $otherProfile['handle'] ?? null, 'status' => $other['status'] ?? 'active']],
        'messages' => array_map(static fn($r) => ['id' => (int)$r['id'], 'mine' => (int)$r['sender_id'] === $uid, 'kind' => $r['kind'], 'body' => $r['body'], 'masked' => (bool)$r['masked'] && (int)$r['sender_id'] === $uid, 'at' => $r['created_at']], $m->fetchAll()),
        'proposal' => $proposal ? ['id' => (int)$proposal['id'], 'amount' => (int)$proposal['amount'], 'days' => (int)$proposal['days'], 'status' => $proposal['status']] : null,
        'contract' => $contract ? contract_public($contract, $uid) : null,
        'paymentsEnabled' => payments_enabled(),
    ]);
}

$in = read_json_body(20000);
if (($in['action'] ?? '') === 'report') {
    $stmt = db()->prepare('SELECT m.*, t.client_id, t.creator_id FROM messages m JOIN threads t ON t.id = m.thread_id WHERE m.id = ?');
    $stmt->execute([(int)($in['messageId'] ?? 0)]);
    $msg = $stmt->fetch();
    if (!$msg || !in_array($uid, [(int)$msg['client_id'], (int)$msg['creator_id']], true) || (int)$msg['sender_id'] === $uid || $msg['kind'] === 'event') {
        json_response(404, ['error' => 'That message was not found.']);
    }
    if (!rate_limit('report_' . $uid, 20, 86400, false)) {
        json_response(429, ['error' => 'You have sent a lot of reports today. We will look at them soon.']);
    }
    $reason = mb_substr(trim(is_string($in['reason'] ?? null) ? $in['reason'] : ''), 0, 300, 'UTF-8');
    $scan = scan_text((string)($msg['original'] ?? $msg['body']));
    $scan['score'] += 6;
    array_unshift($scan['reasons'], 'reported by the other person' . ($reason !== '' ? ": {$reason}" : ''));
    record_signal((int)$msg['sender_id'], 'report', (int)$msg['id'], $scan, (string)($msg['original'] ?? $msg['body']), $uid);
    json_response(200, ['ok' => true]);
}

$t = find_thread_for((int)($in['threadId'] ?? 0), $uid);
$body = is_string($in['body'] ?? null) ? trim(str_replace("\r\n", "\n", $in['body'])) : '';
if ($body === '' || mb_strlen($body, 'UTF-8') > 5000) {
    json_response(422, ['error' => $body === '' ? 'Write a message first.' : 'Keep messages under 5000 characters.']);
}
$other = find_user((int)$t['client_id'] === $uid ? (int)$t['creator_id'] : (int)$t['client_id']);
if (!$other || $other['status'] !== 'active') {
    json_response(409, ['error' => 'This person’s account is not active, so they cannot receive messages.']);
}
if (!rate_limit('message_' . $uid, 300, 3600, false)) {
    json_response(429, ['error' => 'Slow down a little. Try again in a few minutes.']);
}
[$id, $scan] = post_message((int)$t['id'], $uid, $body);
notify_thread($t, $uid, "New message about “{$t['job_title']}”", "{$user['display_name']} sent you a message about “{$t['job_title']}”.");
json_response(201, ['id' => $id, 'masked' => $scan['masked'] !== $body,
    'warning' => $scan['contact'] ? 'We hid the contact details in your message. Keep talking and paying on Pamsika: sharing contact details to work outside it can get an account suspended.'
        : ($scan['score'] >= 6 ? 'Reminder: agreements and payment for Creative Market work must stay on Pamsika.' : null)]);
