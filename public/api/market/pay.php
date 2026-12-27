<?php
/**
 * POST /api/market/pay.php {contractId} — the client starts paying an accepted contract through Pamsika.
 *   Returns {url}: the provider's hosted checkout. Refused while payments are switched off.
 * GET  /api/market/pay.php?ref=… — after the checkout sends the client back: asks the provider and updates the contract.
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET', 'POST');
$user = require_market_account();
$uid = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = db()->prepare('SELECT p.*, c.client_id, c.thread_id FROM payments p JOIN contracts c ON c.id = p.contract_id WHERE p.tx_ref = ?');
    $stmt->execute([(string)($_GET['ref'] ?? '')]);
    $p = $stmt->fetch();
    if (!$p || (int)$p['client_id'] !== $uid) {
        json_response(404, ['error' => 'Payment not found.']);
    }
    $provider = payment_provider();
    if ($p['status'] === 'started' && $provider) {
        try {
            apply_verified_payment($p, $provider->verify($p['tx_ref']));
        } catch (Throwable $e) {
            error_log('payment verify: ' . $e->getMessage());
        }
        $stmt->execute([$p['tx_ref']]);
        $p = $stmt->fetch();
    }
    json_response(200, ['status' => $p['status'], 'threadId' => (int)$p['thread_id']]);
}

if (!payments_enabled()) {
    json_response(403, ['error' => 'Payments through Pamsika are not switched on yet. Pay the creator directly using the details in the contract.', 'code' => 'payments_off']);
}
$in = read_json_body();
$stmt = db()->prepare('SELECT * FROM contracts WHERE id = ? AND client_id = ?');
$stmt->execute([(int)($in['contractId'] ?? 0), $uid]);
$c = $stmt->fetch();
if (!$c) {
    json_response(404, ['error' => 'Contract not found.']);
}
if (!in_array($c['status'], ['active', 'delivered'], true) || $c['payment_status'] !== 'awaiting') {
    json_response(409, ['error' => 'This contract does not need paying now.']);
}
if (!rate_limit('pay_' . $uid, 20, 3600, false)) {
    json_response(429, ['error' => 'Too many tries. Wait a few minutes.']);
}
$provider = payment_provider();
$now = now_utc();
$ref = 'PM-' . $c['id'] . '-' . bin2hex(random_bytes(6));
$fee = fee_for((int)$c['amount'], (float)$c['fee_percent']);
db()->prepare("INSERT INTO payments (contract_id, provider, tx_ref, amount, fee, currency, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'started', ?, ?)")
    ->execute([$c['id'], $provider->name(), $ref, $c['amount'], $fee, $c['currency'], $now, $now]);
$payment = ['id' => (int)db()->lastInsertId(), 'contract_id' => (int)$c['id'], 'tx_ref' => $ref, 'amount' => (int)$c['amount'], 'currency' => $c['currency']];
try {
    $out = $provider->startCheckout($payment, $user, $c['title'],
        site_url('/account/messages/?t=' . $c['thread_id'] . '&pay=' . $ref), site_url('/api/payments/webhook.php'));
} catch (Throwable $e) {
    error_log('payment start: ' . $e->getMessage());
    db()->prepare("UPDATE payments SET status = 'failed', updated_at = ? WHERE id = ?")->execute([now_utc(), $payment['id']]);
    json_response(502, ['error' => 'The payment page did not open. Try again in a minute.']);
}
audit('payment_started', ['payment' => $payment['id'], 'contract' => (int)$c['id']]);
json_response(201, ['url' => $out['url'], 'ref' => $ref]);
