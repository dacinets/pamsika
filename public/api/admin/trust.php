<?php
/**
 * GET  /api/admin/trust.php?status=open|closed — off-platform cases, with every signal behind them.
 * POST {caseId, outcome: dismiss|warn|suspend|ban, note} — a person decides the case.
 * POST {userId, outcome: restore, note} — lifts a suspension or ban.
 * Nothing here happens automatically: detection only opens cases.
 */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/auth.php';
require_once __DIR__ . '/../inc/creators.php';
require_once __DIR__ . '/../inc/detection.php';
require_method('GET', 'POST');
$admin = require_admin();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $status = ($_GET['status'] ?? 'open') === 'closed' ? 'closed' : 'open';
    $stmt = db()->prepare("SELECT c.*, u.display_name, u.email, u.status AS account_status, u.created_at AS joined, u.is_creator, u.is_org, p.handle, d.display_name AS decided_name
        FROM trust_cases c JOIN users u ON u.id = c.user_id LEFT JOIN creator_profiles p ON p.user_id = c.user_id LEFT JOIN users d ON d.id = c.decided_by
        WHERE c.status = ? ORDER BY " . ($status === 'open' ? 'c.score DESC, c.updated_at DESC' : 'c.decided_at DESC') . ' LIMIT 100');
    $stmt->execute([$status]);
    $cases = [];
    $sig = db()->prepare('SELECT s.*, r.display_name AS reporter FROM trust_signals s LEFT JOIN users r ON r.id = s.reported_by WHERE s.case_id = ? ORDER BY s.created_at DESC LIMIT 50');
    $past = db()->prepare("SELECT COUNT(*) FROM trust_cases WHERE user_id = ? AND status = 'closed' AND outcome IN ('warn', 'suspend', 'ban')");
    foreach ($stmt->fetchAll() as $c) {
        $sig->execute([$c['id']]);
        $past->execute([$c['user_id']]);
        $cases[] = [
            'id' => (int)$c['id'], 'score' => (int)$c['score'], 'status' => $c['status'], 'outcome' => $c['outcome'], 'note' => $c['decision_note'],
            'openedAt' => $c['opened_at'], 'decidedAt' => $c['decided_at'], 'decidedBy' => $c['decided_name'], 'priorActions' => (int)$past->fetchColumn(),
            'user' => ['id' => (int)$c['user_id'], 'name' => $c['display_name'], 'email' => $c['email'], 'status' => $c['account_status'], 'joined' => $c['joined'], 'handle' => $c['handle'],
                'roles' => array_values(array_filter([$c['is_creator'] ? 'creator' : null, $c['is_org'] ? 'organisation' : null]))],
            'signals' => array_map(static fn($s) => ['id' => (int)$s['id'], 'source' => $s['source'], 'score' => (int)$s['score'], 'reasons' => json_list($s['reasons']), 'excerpt' => $s['excerpt'],
                'ai' => $s['ai_verdict'], 'reporter' => $s['reporter'], 'at' => $s['created_at']], $sig->fetchAll()),
        ];
    }
    $counts = [];
    foreach (db()->query('SELECT status, COUNT(*) AS n FROM trust_cases GROUP BY status')->fetchAll() as $r) {
        $counts[$r['status']] = (int)$r['n'];
    }
    json_response(200, ['cases' => $cases, 'counts' => $counts, 'aiCheck' => !empty(pamsika_config()['detection']['ai_check'])]);
}

$in = read_json_body();
$outcome = (string)($in['outcome'] ?? '');
$note = mb_substr(trim(is_string($in['note'] ?? null) ? $in['note'] : ''), 0, 1000, 'UTF-8');
if (!in_array($outcome, ['dismiss', 'warn', 'suspend', 'ban', 'restore'], true)) {
    json_response(400, ['error' => 'Choose dismiss, warn, suspend, ban or restore.']);
}
if ($outcome !== 'dismiss' && $note === '') {
    json_response(422, ['error' => 'Write the reason. The member sees it in the email.', 'errors' => ['note' => 'Add a reason.']]);
}
$now = now_utc();

if ($outcome === 'restore') {
    $u = find_user((int)($in['userId'] ?? 0));
    if (!$u) {
        json_response(404, ['error' => 'That account was not found.']);
    }
    db()->prepare("UPDATE users SET status = 'active', updated_at = ? WHERE id = ?")->execute([$now, $u['id']]);
    audit('trust_restore', ['by' => $admin['id'], 'user' => (int)$u['id'], 'note' => $note]);
    send_mail($u['email'], 'Your Pamsika account is active again', "Hi " . explode(' ', $u['display_name'])[0] . ",\n\nYour account is active again.\n\n{$note}\n\nThe Pamsika team\n");
    json_response(200, ['ok' => true]);
}

$stmt = db()->prepare("SELECT * FROM trust_cases WHERE id = ? AND status = 'open'");
$stmt->execute([(int)($in['caseId'] ?? 0)]);
$case = $stmt->fetch();
if (!$case) {
    json_response(404, ['error' => 'That case is closed or was not found.']);
}
$u = find_user((int)$case['user_id']);
if ($u && (int)$u['is_admin'] === 1 && $outcome !== 'dismiss' && $outcome !== 'warn') {
    json_response(409, ['error' => 'Admins cannot be suspended or banned from here. Remove their admin role first.']);
}
db()->prepare("UPDATE trust_cases SET status = 'closed', outcome = ?, decision_note = ?, decided_by = ?, decided_at = ?, updated_at = ? WHERE id = ?")
    ->execute([$outcome, $note ?: null, $admin['id'], $now, $now, $case['id']]);
if ($outcome === 'dismiss') {
    // A false alarm: its points stop counting toward the next case.
    db()->prepare('UPDATE trust_signals SET score = 0 WHERE case_id = ?')->execute([$case['id']]);
}
if ($outcome === 'suspend' || $outcome === 'ban') {
    db()->prepare('UPDATE users SET status = ?, session_version = session_version + 1, updated_at = ? WHERE id = ?')->execute([$outcome === 'ban' ? 'banned' : 'suspended', $now, $case['user_id']]);
}
audit('trust_' . $outcome, ['by' => $admin['id'], 'case' => (int)$case['id'], 'user' => (int)$case['user_id']]);
if ($u && $outcome !== 'dismiss') {
    $first = explode(' ', $u['display_name'])[0];
    $mail = [
        'warn' => ["A reminder about working on Pamsika", "Hi {$first},\n\nWe noticed messages that tried to move Creative Market work or payment off Pamsika. That is against the terms you agreed to when you joined.\n\n{$note}\n\nPlease keep conversations, contracts and payment on Pamsika. If it happens again, your account may be suspended or closed.\n\nThe Pamsika team\n"],
        'suspend' => ['Your Pamsika account is suspended', "Hi {$first},\n\nWe have suspended your account while we look at activity that broke the rule on keeping Creative Market work and payment on Pamsika.\n\n{$note}\n\nYou can still sign in and read your account, but you cannot message, propose or post. Reply to this email if you think this is a mistake.\n\nThe Pamsika team\n"],
        'ban' => ['Your Pamsika account has been closed', "Hi {$first},\n\nWe have closed your account for taking Creative Market work or payment off Pamsika, which the terms do not allow.\n\n{$note}\n\nIf you think this is a mistake, reply to this email within 30 days and a person will review it.\n\nThe Pamsika team\n"],
    ][$outcome];
    send_mail($u['email'], $mail[0], $mail[1]);
}
json_response(200, ['ok' => true]);
