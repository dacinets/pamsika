<?php
/**
 * GET  /api/market/contracts.php — your contracts, as client and as creator.
 * POST {action:'offer', threadId, title, scope, amount, dueDate} — the client offers a contract.
 * POST {action:'accept', id, payoutNote} — the creator accepts; while payments are off they say how to be paid.
 * POST {action:'decline', id} — the creator declines the offer.
 * POST {action:'mark_paid', id} — while payments are off, the client records that they paid the creator directly.
 * POST {action:'deliver', id, note} — the creator marks the work delivered.
 * POST {action:'complete', id, rating, review} — the client accepts the delivery and closes the contract.
 * POST {action:'cancel', id, reason} — the client withdraws an offer, or either side ends an active contract.
 *
 * Payments are built but switched off. Until they are on, the deal is still made and recorded
 * here (that is what keeps it on Pamsika), and the client pays the creator directly as the
 * contract says. When payments are switched on, the client funds the contract through
 * Pamsika before work starts and the creator is paid on completion (see inc/payments.php).
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET', 'POST');
$user = require_market_account();
$uid = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = db()->prepare('SELECT c.*, CASE WHEN c.client_id = ? THEN cu.display_name ELSE ku.display_name END AS counterpart_name FROM contracts c JOIN users ku ON ku.id = c.client_id JOIN users cu ON cu.id = c.creator_id WHERE c.client_id = ? OR c.creator_id = ? ORDER BY c.updated_at DESC');
    $stmt->execute([$uid, $uid, $uid]);
    json_response(200, ['contracts' => array_map(static fn($c) => contract_public($c, $uid), $stmt->fetchAll()), 'paymentsEnabled' => payments_enabled()]);
}

$in = read_json_body(20000);
$action = (string)($in['action'] ?? '');
$now = now_utc();
$thread = static function (int $id): array {
    $t = db()->prepare('SELECT t.*, j.title AS job_title FROM threads t JOIN jobs j ON j.id = t.job_id WHERE t.id = ?');
    $t->execute([$id]);
    return $t->fetch();
};

if ($action === 'offer') {
    $t = find_thread_for((int)($in['threadId'] ?? 0), $uid);
    if ((int)$t['client_id'] !== $uid) {
        json_response(403, ['error' => 'Only the client can offer a contract.']);
    }
    $open = db()->prepare("SELECT COUNT(*) FROM contracts WHERE thread_id = ? AND status IN ('offered', 'active', 'delivered')");
    $open->execute([$t['id']]);
    if ((int)$open->fetchColumn() > 0) {
        json_response(409, ['error' => 'There is already an open contract in this conversation.']);
    }
    $errors = [];
    $title = mb_substr(trim((string)($in['title'] ?? '')), 0, 140, 'UTF-8') ?: $t['job_title'];
    $scope = trim(str_replace("\r\n", "\n", (string)($in['scope'] ?? '')));
    if (mb_strlen($scope, 'UTF-8') < 30) {
        $errors['scope'] = 'Write what will be delivered, in what form and by when. At least 30 characters.';
    }
    $amount = is_numeric($in['amount'] ?? null) ? (int)$in['amount'] : 0;
    if ($amount < 1000) {
        $errors['amount'] = 'Enter the agreed price in Malawi kwacha.';
    }
    $due = is_string($in['dueDate'] ?? null) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $in['dueDate']) ? $in['dueDate'] : null;
    $scan = scan_text($scope);
    if ($scan['contact']) {
        $errors['scope'] = 'Remove contact details from the contract.';
    }
    if ($errors) {
        json_response(422, ['error' => 'Check the highlighted fields.', 'errors' => $errors]);
    }
    $p = db()->prepare('SELECT id FROM proposals WHERE job_id = ? AND creator_id = ?');
    $p->execute([$t['job_id'], $t['creator_id']]);
    $fee = payments_enabled() ? payments_fee_percent() : 0.0;
    db()->prepare("INSERT INTO contracts (job_id, proposal_id, thread_id, client_id, creator_id, title, scope, amount, currency, due_date, status, payment_status, fee_percent, offered_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'MWK', ?, 'offered', 'not_collected', ?, ?, ?)")
        ->execute([$t['job_id'], $p->fetchColumn() ?: null, $t['id'], $uid, $t['creator_id'], $title, $scope, $amount, $due, payments_enabled() ? $fee : 0, $now, $now]);
    $id = (int)db()->lastInsertId();
    post_message((int)$t['id'], $uid, "Contract offered: “{$title}” for " . format_money($amount) . ($due ? ", due {$due}" : '') . '.', 'event');
    notify_thread($t, $uid, "Contract offer for “{$t['job_title']}”", "{$user['display_name']} offered you a contract: “{$title}” for " . format_money($amount) . '.');
    audit('contract_offered', ['contract' => $id, 'by' => $uid]);
    json_response(201, ['contractId' => $id]);
}

$stmt = db()->prepare('SELECT * FROM contracts WHERE id = ? AND (client_id = ? OR creator_id = ?)');
$stmt->execute([(int)($in['id'] ?? 0), $uid, $uid]);
$c = $stmt->fetch();
if (!$c) {
    json_response(404, ['error' => 'That contract was not found.']);
}
$isClient = (int)$c['client_id'] === $uid;
$t = $thread((int)$c['thread_id']);
$move = static function (string $from, string $to, array $extra, string $event, string $mail) use ($c, $uid, $t, $now): never {
    if (!in_array($c['status'], explode('|', $from), true)) {
        json_response(409, ['error' => 'This contract has already moved on. Refresh to see where it is.']);
    }
    $sets = ['status = ?', 'updated_at = ?'];
    $args = [$to, $now];
    foreach ($extra as $col => $val) {
        $sets[] = "{$col} = ?";
        $args[] = $val;
    }
    $args[] = $c['id'];
    db()->prepare('UPDATE contracts SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($args);
    post_message((int)$c['thread_id'], $uid, $event, 'event');
    notify_thread($t, $uid, "Contract update: “{$c['title']}”", $mail);
    audit('contract_' . $to, ['contract' => (int)$c['id'], 'by' => $uid]);
    json_response(200, ['ok' => true, 'status' => $to]);
};

switch ($action) {
    case 'accept':
        if ($isClient) {
            json_response(403, ['error' => 'Only the creator can accept this offer.']);
        }
        $payout = mb_substr(trim((string)($in['payoutNote'] ?? '')), 0, 300, 'UTF-8');
        if ($payout === '') {
            json_response(422, ['error' => 'Say how you want to be paid, for example “Airtel Money, registered name Chikondi Banda”.', 'errors' => ['payoutNote' => 'Add how you want to be paid.']]);
        }
        if (payments_enabled()) {
            db()->prepare("UPDATE contracts SET payment_status = 'awaiting' WHERE id = ? AND payment_status = 'not_collected'")->execute([$c['id']]);
        }
        db()->prepare("UPDATE proposals SET status = 'hired', updated_at = ? WHERE job_id = ? AND creator_id = ?")->execute([$now, $c['job_id'], $c['creator_id']]);
        db()->prepare("UPDATE jobs SET status = 'filled', updated_at = ? WHERE id = ? AND status = 'open'")->execute([$now, $c['job_id']]);
        $move('offered', 'active', ['accepted_at' => $now, 'payout_note' => $payout ?: null], 'Contract accepted. Work has started.', "{$user['display_name']} accepted the contract “{$c['title']}”. Work has started.");
    case 'decline':
        if ($isClient) {
            json_response(403, ['error' => 'Only the creator can decline this offer.']);
        }
        $move('offered', 'declined', ['ended_at' => $now], 'The creator declined the contract offer.', "{$user['display_name']} declined the contract offer “{$c['title']}”.");
    case 'deliver':
        if ($isClient) {
            json_response(403, ['error' => 'Only the creator can mark the work delivered.']);
        }
        $note = mb_substr(trim((string)($in['note'] ?? '')), 0, 2000, 'UTF-8');
        if ($note !== '') {
            post_message((int)$c['thread_id'], $uid, $note);
        }
        $move('active', 'delivered', ['delivered_at' => $now], 'Work marked as delivered. The client can now review it.', "{$user['display_name']} delivered the work for “{$c['title']}”. Review it and close the contract when you are happy.");
    case 'complete':
        if (!$isClient) {
            json_response(403, ['error' => 'Only the client can close the contract.']);
        }
        $rating = is_numeric($in['rating'] ?? null) ? max(1, min(5, (int)$in['rating'])) : null;
        $review = mb_substr(trim((string)($in['review'] ?? '')), 0, 600, 'UTF-8');
        if ($review !== '' && ($s = scan_text($review))['score'] > 0) {
            record_signal($uid, 'review', (int)$c['id'], $s, $review);
            $review = $s['masked'];
        }
        if ($c['payment_status'] === 'held') {
            db()->prepare("UPDATE contracts SET payment_status = 'release_due' WHERE id = ?")->execute([$c['id']]);
            db()->prepare("UPDATE payments SET status = 'release_due', updated_at = ? WHERE contract_id = ? AND status = 'held'")->execute([$now, $c['id']]);
        }
        $move('delivered|active', 'completed', ['completed_at' => $now, 'client_rating' => $rating, 'client_review' => $review ?: null], 'Contract completed. Thank you both.', "{$user['display_name']} closed the contract “{$c['title']}” as complete.");
    case 'mark_paid':
        if (!$isClient) {
            json_response(403, ['error' => 'Only the client can record a direct payment.']);
        }
        // Contracts agreed while payments were off stay direct, even after payments are switched on.
        if (!in_array($c['status'], ['active', 'delivered', 'completed'], true) || $c['payment_status'] !== 'not_collected') {
            json_response(409, ['error' => 'This contract cannot be marked paid now.']);
        }
        db()->prepare("UPDATE contracts SET payment_status = 'paid_direct', updated_at = ? WHERE id = ?")->execute([$now, $c['id']]);
        post_message((int)$c['thread_id'], $uid, 'The client recorded that they paid ' . format_money((int)$c['amount']) . ' directly, as agreed in the contract.', 'event');
        audit('contract_paid_direct', ['contract' => (int)$c['id'], 'by' => $uid]);
        json_response(200, ['ok' => true, 'status' => $c['status']]);
    case 'cancel':
        $reason = mb_substr(trim((string)($in['reason'] ?? '')), 0, 500, 'UTF-8');
        if ($c['status'] === 'offered' && !$isClient) {
            json_response(403, ['error' => 'Decline the offer instead.']);
        }
        if ($c['status'] !== 'offered' && $reason === '') {
            json_response(422, ['error' => 'Say why you are ending the contract.', 'errors' => ['reason' => 'Add a short reason.']]);
        }
        if ($c['payment_status'] === 'held') {
            // The money goes back to the client. A person checks before it is refunded.
            db()->prepare("UPDATE contracts SET payment_status = 'refund_due' WHERE id = ?")->execute([$c['id']]);
            db()->prepare("UPDATE payments SET status = 'refund_due', updated_at = ? WHERE contract_id = ? AND status = 'held'")->execute([$now, $c['id']]);
        }
        $move('offered|active|delivered', 'cancelled', ['ended_at' => $now], ($isClient ? 'The client' : 'The creator') . ' ended the contract.' . ($reason ? " Reason: {$reason}" : ''), "{$user['display_name']} ended the contract “{$c['title']}”." . ($reason ? " Reason: {$reason}" : ''));
}
json_response(400, ['error' => 'Unknown request.']);
