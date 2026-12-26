<?php
/**
 * POST /api/payments/webhook.php — the payment provider says a payment changed.
 * The signature is checked, and then the provider is asked directly: the webhook body is never trusted on its own.
 */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/auth.php';
require_once __DIR__ . '/../inc/creators.php';
require_once __DIR__ . '/../inc/market.php';
require_method('POST');
$provider = payment_provider();
if (!$provider) {
    json_response(404, ['error' => 'Not found.']);
}
$raw = (string)file_get_contents('php://input', false, null, 0, 65536);
$headers = array_change_key_case(function_exists('getallheaders') ? (getallheaders() ?: []) : [], CASE_LOWER);
if (!$provider->webhookSignatureValid($raw, $headers)) {
    json_response(401, ['error' => 'Bad signature.']);
}
$body = json_decode($raw, true);
$ref = (string)($body['tx_ref'] ?? $body['data']['tx_ref'] ?? '');
$stmt = db()->prepare("SELECT * FROM payments WHERE tx_ref = ?");
$stmt->execute([$ref]);
$p = $stmt->fetch();
if (!$p) {
    json_response(200, ['ok' => true]); // not ours; answer 200 so the provider stops retrying
}
if ($p['status'] === 'started') {
    try {
        apply_verified_payment($p, $provider->verify($ref));
    } catch (Throwable $e) {
        error_log('webhook verify: ' . $e->getMessage());
        json_response(503, ['error' => 'Try again.']);
    }
}
json_response(200, ['ok' => true]);
