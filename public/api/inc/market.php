<?php
/** Creative Market briefs, proposals, threads and contracts: shared rules and shapes. */
declare(strict_types=1);

// pending: waiting for an admin to approve it; declined: sent back by an admin (the owner can edit and resend).
const JOB_STATUSES = ['pending', 'open', 'closed', 'filled', 'declined', 'removed'];
/** Statuses only the brief's owner (and admins) may see. */
const JOB_PRIVATE_STATUSES = ['pending', 'declined', 'removed'];

/**
 * While on, new and edited briefs wait for an admin before they go public.
 * Admin > Moderation has the switch; market.review_jobs in the config sets the starting value (on).
 */
function jobs_need_review(): bool
{
    require_once __DIR__ . '/payments.php';
    $default = (pamsika_config()['market']['review_jobs'] ?? true) ? '1' : '0';
    return setting('jobs_review', $default) === '1';
}
const CONTRACT_STATUSES = ['offered', 'active', 'delivered', 'completed', 'declined', 'cancelled'];

/** Full sign-in, active and confirmed; writes need all three. */
function require_market_account(): array
{
    $user = require_account('full');
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
        if ($user['status'] !== 'active') {
            json_response(403, ['error' => 'This account cannot do that right now.', 'code' => 'suspended']);
        }
        if ($user['email_verified_at'] === null) {
            json_response(403, ['error' => 'Confirm your email first. You can send the link again from your account page.', 'code' => 'email_unverified']);
        }
    }
    return $user;
}

function find_job(int $id): ?array
{
    $stmt = db()->prepare('SELECT j.*, u.display_name AS client_name FROM jobs j JOIN users u ON u.id = j.client_id WHERE j.id = ?');
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

function job_public(array $j): array
{
    return [
        'id' => (int)$j['id'], 'title' => $j['title'], 'description' => $j['description'], 'discipline' => $j['discipline'],
        'budgetType' => $j['budget_type'], 'budgetMin' => $j['budget_min'] !== null ? (int)$j['budget_min'] : null, 'budgetMax' => $j['budget_max'] !== null ? (int)$j['budget_max'] : null,
        'currency' => $j['currency'], 'location' => $j['location'], 'remote' => (bool)$j['remote'], 'deadline' => $j['deadline'],
        'status' => $j['status'], 'client' => $j['org_name'] !== '' ? $j['org_name'] : ($j['client_name'] ?? ''), 'createdAt' => $j['created_at'],
    ];
}

function format_money(?int $amount, string $currency = 'MWK'): string
{
    return $amount === null ? '' : $currency . ' ' . number_format($amount);
}

function budget_label(array $j): string
{
    $min = $j['budget_min'] !== null ? (int)$j['budget_min'] : null;
    $max = $j['budget_max'] !== null ? (int)$j['budget_max'] : null;
    $suffix = $j['budget_type'] === 'hourly' ? ' an hour' : '';
    if ($min && $max && $min !== $max) {
        return format_money($min, $j['currency']) . ' – ' . number_format($max) . $suffix;
    }
    if ($min || $max) {
        return format_money($max ?: $min, $j['currency']) . $suffix;
    }
    return 'Open to proposals';
}

function find_thread_for(int $threadId, int $userId): array
{
    $stmt = db()->prepare('SELECT t.*, j.title AS job_title, j.status AS job_status FROM threads t JOIN jobs j ON j.id = t.job_id WHERE t.id = ? AND (t.client_id = ? OR t.creator_id = ?)');
    $stmt->execute([$threadId, $userId, $userId]);
    $t = $stmt->fetch();
    if (!$t) {
        json_response(404, ['error' => 'That conversation was not found.']);
    }
    return $t;
}

function thread_for_job(int $jobId, int $clientId, int $creatorId): int
{
    $stmt = db()->prepare('SELECT id FROM threads WHERE job_id = ? AND creator_id = ?');
    $stmt->execute([$jobId, $creatorId]);
    $id = $stmt->fetchColumn();
    if ($id !== false) {
        return (int)$id;
    }
    $now = now_utc();
    db()->prepare('INSERT INTO threads (job_id, client_id, creator_id, last_message_at, created_at) VALUES (?, ?, ?, ?, ?)')->execute([$jobId, $clientId, $creatorId, $now, $now]);
    return (int)db()->lastInsertId();
}

/**
 * Post a message into a thread. Text from people is scanned: contact details are masked
 * for the reader and the hit becomes a trust signal. Returns [messageId, scan].
 */
function post_message(int $threadId, int $senderId, string $body, string $kind = 'text'): array
{
    $scan = $kind === 'event' ? ['score' => 0, 'reasons' => [], 'masked' => $body, 'contact' => false] : scan_text($body);
    $now = now_utc();
    db()->prepare('INSERT INTO messages (thread_id, sender_id, kind, body, original, risk, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([$threadId, $senderId, $kind, $scan['masked'], $scan['masked'] !== $body ? $body : null, $scan['score'], $now]);
    $id = (int)db()->lastInsertId();
    $t = db()->prepare('SELECT client_id, creator_id FROM threads WHERE id = ?');
    $t->execute([$threadId]);
    $row = $t->fetch();
    $col = $row && (int)$row['client_id'] === $senderId ? 'client_read_at' : 'creator_read_at';
    db()->prepare("UPDATE threads SET last_message_at = ?, {$col} = ? WHERE id = ?")->execute([$now, $now, $threadId]);
    if ($scan['score'] > 0) {
        record_signal($senderId, 'message', $id, $scan, $body);
    }
    return [$id, $scan];
}

/** Email the other person about new activity, at most once every 15 minutes per thread. */
function notify_thread(array $thread, int $senderId, string $subject, string $line): void
{
    $to = (int)$thread['client_id'] === $senderId ? (int)$thread['creator_id'] : (int)$thread['client_id'];
    $u = find_user($to);
    if (!$u || !rate_limit('notify_thread_' . $thread['id'] . '_' . $to, 1, 900, false)) {
        return;
    }
    send_mail($u['email'], $subject, "Hi " . explode(' ', $u['display_name'])[0] . ",\n\n{$line}\n\nReply on Pamsika: " . site_url('/account/messages/?t=' . $thread['id']) . "\n\nKeep messages and payment on Pamsika. It protects both of you if something goes wrong.\n\nThe Pamsika team\n");
}

require_once __DIR__ . '/payments.php';

/** Payments through Pamsika are live (an admin switched them on and a provider is set up). */
function payments_enabled(): bool
{
    return payments_live();
}

function contract_public(array $c, int $viewer): array
{
    return [
        'id' => (int)$c['id'], 'jobId' => (int)$c['job_id'], 'threadId' => (int)$c['thread_id'], 'title' => $c['title'], 'scope' => $c['scope'],
        'amount' => (int)$c['amount'], 'currency' => $c['currency'], 'dueDate' => $c['due_date'], 'status' => $c['status'], 'paymentStatus' => $c['payment_status'],
        // While payments are off the client needs the creator's payout details to pay them; once on, only the creator and Pamsika see them.
        'payoutNote' => ((int)$c['client_id'] !== $viewer || $c['payment_status'] === 'not_collected' || $c['payment_status'] === 'paid_direct') ? ($c['payout_note'] ?? null) : null,
        'feePercent' => (float)$c['fee_percent'], 'creatorReceives' => (int)$c['amount'] - fee_for((int)$c['amount'], (float)$c['fee_percent']),
        'role' => (int)$c['client_id'] === $viewer ? 'client' : 'creator', 'offeredAt' => $c['offered_at'], 'acceptedAt' => $c['accepted_at'],
        'deliveredAt' => $c['delivered_at'], 'completedAt' => $c['completed_at'], 'rating' => $c['client_rating'] !== null ? (int)$c['client_rating'] : null, 'review' => $c['client_review'],
        'counterpart' => $c['counterpart_name'] ?? null,
    ];
}
