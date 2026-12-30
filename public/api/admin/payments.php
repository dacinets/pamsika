<?php
/**
 * GET  /api/admin/payments.php — the payments switch, the fee, provider readiness, and money waiting to move.
 * POST {action:'settings', enabled, feePercent} — turns payments through Pamsika on or off.
 * POST {action:'paid_out'|'refunded', paymentId, reference} — records a payout to the creator or a refund to the client.
 */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/auth.php';
require_once __DIR__ . '/../inc/creators.php';
require_once __DIR__ . '/../inc/market.php';
require_method('GET', 'POST');
$admin = require_admin();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = db()->query("SELECT p.*, c.title, c.payout_note, c.thread_id, cu.display_name AS client_name, cr.display_name AS creator_name
        FROM payments p JOIN contracts c ON c.id = p.contract_id JOIN users cu ON cu.id = c.client_id JOIN users cr ON cr.id = c.creator_id
        WHERE p.status <> 'failed' ORDER BY CASE p.status WHEN 'release_due' THEN 0 WHEN 'refund_due' THEN 1 WHEN 'held' THEN 2 ELSE 3 END, p.updated_at DESC LIMIT 200")->fetchAll();
    $direct = (int)db()->query("SELECT COUNT(*) FROM contracts WHERE payment_status = 'paid_direct'")->fetchColumn();
    $cfg = payments_config();
    json_response(200, [
        'switchedOn' => setting('payments_enabled', !empty($cfg['enabled']) ? '1' : '0') === '1',
        'live' => payments_live(),
        'provider' => $cfg['provider'] ?? 'paychangu',
        'providerReady' => payment_provider() !== null,
        'feePercent' => payments_fee_percent(),
        'directPaid' => $direct,
        'payments' => array_map(static fn($p) => [
            'id' => (int)$p['id'], 'contractTitle' => $p['title'], 'client' => $p['client_name'], 'creator' => $p['creator_name'],
            'amount' => (int)$p['amount'], 'fee' => (int)$p['fee'], 'payout' => (int)$p['amount'] - (int)$p['fee'], 'status' => $p['status'],
            'txRef' => $p['tx_ref'], 'payoutNote' => $p['payout_note'], 'payoutRef' => $p['payout_ref'], 'at' => $p['updated_at'],
        ], $rows),
    ]);
}

$in = read_json_body();
$action = (string)($in['action'] ?? '');
if ($action === 'settings') {
    $on = !empty($in['enabled']);
    $fee = is_numeric($in['feePercent'] ?? null) ? (float)$in['feePercent'] : payments_fee_percent();
    if ($fee < 0 || $fee > 30) {
        json_response(422, ['error' => 'Choose a fee from 0 to 30 percent.', 'errors' => ['feePercent' => 'From 0 to 30.']]);
    }
    if ($on && payment_provider() === null) {
        json_response(409, ['error' => 'Add the payment provider keys to the server config first. See DEPLOYMENT.md, Payments.', 'code' => 'provider_not_ready']);
    }
    set_setting('payments_enabled', $on ? '1' : '0', (int)$admin['id']);
    set_setting('payments_fee_percent', (string)round($fee, 2), (int)$admin['id']);
    audit('payments_settings', ['by' => (int)$admin['id'], 'enabled' => $on, 'fee' => $fee]);
    json_response(200, ['ok' => true, 'live' => payments_live()]);
}

if ($action === 'paid_out' || $action === 'refunded') {
    $ref = mb_substr(trim((string)($in['reference'] ?? '')), 0, 120, 'UTF-8');
    if ($ref === '') {
        json_response(422, ['error' => 'Add the transfer reference so it can be traced later.', 'errors' => ['reference' => 'Add the reference.']]);
    }
    $from = $action === 'paid_out' ? 'release_due' : 'refund_due';
    $to = $action === 'paid_out' ? 'released' : 'refunded';
    $now = now_utc();
    $upd = db()->prepare('UPDATE payments SET status = ?, payout_ref = ?, paid_out_by = ?, paid_out_at = ?, updated_at = ? WHERE id = ? AND status = ?');
    $upd->execute([$to, $ref, $admin['id'], $now, $now, (int)($in['paymentId'] ?? 0), $from]);
    if ($upd->rowCount() === 0) {
        json_response(409, ['error' => 'That payment is not waiting for this step.']);
    }
    $stmt = db()->prepare('SELECT c.* FROM payments p JOIN contracts c ON c.id = p.contract_id WHERE p.id = ?');
    $stmt->execute([(int)$in['paymentId']]);
    $c = $stmt->fetch();
    db()->prepare('UPDATE contracts SET payment_status = ?, updated_at = ? WHERE id = ?')->execute([$to, $now, $c['id']]);
    post_message((int)$c['thread_id'], (int)$admin['id'], $action === 'paid_out' ? 'Pamsika paid the creator for this contract.' : 'Pamsika refunded the client for this contract.', 'event');
    audit('payment_' . $to, ['by' => (int)$admin['id'], 'payment' => (int)$in['paymentId']]);
    json_response(200, ['ok' => true]);
}
json_response(400, ['error' => 'Unknown action.']);
