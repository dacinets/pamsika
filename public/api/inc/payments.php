<?php
/**
 * Payments through Pamsika: built, and switched off until an admin turns them on.
 *
 * While off, clients pay creators directly and record it on the contract (see market/contracts.php).
 * When on, the client pays the contract amount to Pamsika through a provider's hosted checkout,
 * Pamsika holds it, and pays the creator (less the fee) once the client closes the contract.
 * Payouts are recorded by an admin: automatic payouts need a licensed partner and a lawyer's sign-off.
 *
 * Providers sit behind PaymentProvider so PayChangu (Airtel Money, TNM Mpamba, cards) can be swapped.
 * CHECK BEFORE SWITCHING ON: the PayChangu endpoints and fields below follow their public docs as of
 * December 2026 (https://developer.paychangu.com/docs). Test in their sandbox first.
 */
declare(strict_types=1);

interface PaymentProvider
{
    public function name(): string;
    /** Keys and settings are present. */
    public function ready(): bool;
    /** Starts a hosted checkout. Returns ['url' => string, 'ref' => ?string] or throws. */
    public function startCheckout(array $payment, array $client, string $title, string $returnUrl, string $callbackUrl): array;
    /** Asks the provider what happened. Returns ['status' => paid|pending|failed, 'amount' => int, 'currency' => string, 'ref' => ?string]. */
    public function verify(string $txRef): array;
    /** True when a webhook body carries the provider's signature. */
    public function webhookSignatureValid(string $rawBody, array $headers): bool;
}

final class PayChanguProvider implements PaymentProvider
{
    private const BASE = 'https://api.paychangu.com';
    public function __construct(private array $cfg) {}
    public function name(): string { return 'paychangu'; }
    public function ready(): bool { return ($this->cfg['paychangu_secret_key'] ?? '') !== '' && ($this->cfg['paychangu_webhook_secret'] ?? '') !== ''; }

    private function request(string $method, string $path, ?array $body = null): array
    {
        if (!function_exists('curl_init')) {
            throw new RuntimeException('curl is not available.');
        }
        $ch = curl_init(self::BASE . $path);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20,
            CURLOPT_HTTPHEADER => ['Accept: application/json', 'Content-Type: application/json', 'Authorization: Bearer ' . $this->cfg['paychangu_secret_key']],
        ]);
        if ($body !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
        }
        $raw = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $data = is_string($raw) ? json_decode($raw, true) : null;
        if ($code >= 400 || !is_array($data)) {
            throw new RuntimeException("PayChangu answered {$code}.");
        }
        return $data;
    }

    public function startCheckout(array $payment, array $client, string $title, string $returnUrl, string $callbackUrl): array
    {
        $names = explode(' ', trim($client['display_name']), 2);
        $data = $this->request('POST', '/payment', [
            'amount' => (string)$payment['amount'], 'currency' => $payment['currency'], 'tx_ref' => $payment['tx_ref'],
            'email' => $client['email'], 'first_name' => $names[0], 'last_name' => $names[1] ?? '',
            'callback_url' => $callbackUrl, 'return_url' => $returnUrl,
            'customization' => ['title' => 'Pamsika contract', 'description' => mb_substr($title, 0, 100, 'UTF-8')],
        ]);
        $url = $data['data']['checkout_url'] ?? $data['checkout_url'] ?? null;
        if (!is_string($url) || !str_starts_with($url, 'https://')) {
            throw new RuntimeException('PayChangu did not return a checkout link.');
        }
        return ['url' => $url, 'ref' => null];
    }

    public function verify(string $txRef): array
    {
        $data = $this->request('GET', '/verify-payment/' . rawurlencode($txRef));
        $d = $data['data'] ?? [];
        $status = strtolower((string)($d['status'] ?? $data['status'] ?? ''));
        return [
            'status' => in_array($status, ['success', 'successful', 'paid'], true) ? 'paid' : (in_array($status, ['failed', 'cancelled', 'canceled'], true) ? 'failed' : 'pending'),
            'amount' => (int)round((float)($d['amount'] ?? 0)), 'currency' => strtoupper((string)($d['currency'] ?? '')),
            'ref' => isset($d['reference']) ? (string)$d['reference'] : null, 'tx_ref' => (string)($d['tx_ref'] ?? ''),
        ];
    }

    public function webhookSignatureValid(string $rawBody, array $headers): bool
    {
        $sig = (string)($headers['signature'] ?? '');
        return $sig !== '' && hash_equals(hash_hmac('sha256', $rawBody, (string)$this->cfg['paychangu_webhook_secret']), $sig);
    }
}

/** For tests and local development only: never available when app.url is https. */
final class SandboxProvider implements PaymentProvider
{
    public function name(): string { return 'sandbox'; }
    public function ready(): bool { return !str_starts_with((string)(pamsika_config()['app']['url'] ?? ''), 'https://'); }
    public function startCheckout(array $payment, array $client, string $title, string $returnUrl, string $callbackUrl): array
    {
        return ['url' => $returnUrl . (str_contains($returnUrl, '?') ? '&' : '?') . 'sandbox=1', 'ref' => 'sandbox-' . $payment['tx_ref']];
    }
    public function verify(string $txRef): array
    {
        $stmt = db()->prepare('SELECT amount, currency FROM payments WHERE tx_ref = ?');
        $stmt->execute([$txRef]);
        $p = $stmt->fetch();
        return ['status' => $p ? 'paid' : 'failed', 'amount' => (int)($p['amount'] ?? 0), 'currency' => $p['currency'] ?? 'MWK', 'ref' => 'sandbox-' . $txRef, 'tx_ref' => $txRef];
    }
    public function webhookSignatureValid(string $rawBody, array $headers): bool { return $this->ready(); }
}

function payments_config(): array
{
    return pamsika_config()['payments'] ?? [];
}

function payment_provider(): ?PaymentProvider
{
    $cfg = payments_config();
    $p = match ($cfg['provider'] ?? 'paychangu') {
        'paychangu' => new PayChanguProvider($cfg),
        'sandbox' => new SandboxProvider(),
        default => null,
    };
    return $p && $p->ready() ? $p : null;
}

function setting(string $name, ?string $default = null): ?string
{
    $stmt = db()->prepare('SELECT value FROM settings WHERE name = ?');
    $stmt->execute([$name]);
    $v = $stmt->fetchColumn();
    return $v === false ? $default : (string)$v;
}

function set_setting(string $name, string $value, int $by): void
{
    $sql = is_sqlite()
        ? 'INSERT INTO settings (name, value, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at'
        : 'INSERT INTO settings (name, value, updated_by, updated_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value), updated_by = VALUES(updated_by), updated_at = VALUES(updated_at)';
    db()->prepare($sql)->execute([$name, $value, $by, now_utc()]);
}

/** On only when an admin switched it on (or config defaults it on) AND a provider is set up. */
function payments_live(): bool
{
    $on = setting('payments_enabled', !empty(payments_config()['enabled']) ? '1' : '0') === '1';
    return $on && payment_provider() !== null;
}

function payments_fee_percent(): float
{
    $v = (float)setting('payments_fee_percent', (string)(payments_config()['fee_percent'] ?? 0));
    return max(0.0, min(30.0, $v));
}

function fee_for(int $amount, float $percent): int
{
    return (int)round($amount * $percent / 100);
}

/** A verified payment funds the contract. Safe to call twice: only the first call changes anything. */
function apply_verified_payment(array $payment, array $result): bool
{
    if ($result['status'] !== 'paid' || $result['amount'] < (int)$payment['amount'] || ($result['currency'] !== '' && $result['currency'] !== $payment['currency'])) {
        if ($result['status'] === 'failed') {
            db()->prepare("UPDATE payments SET status = 'failed', updated_at = ? WHERE id = ? AND status = 'started'")->execute([now_utc(), $payment['id']]);
        }
        return false;
    }
    $now = now_utc();
    $upd = db()->prepare("UPDATE payments SET status = 'held', provider_ref = ?, updated_at = ? WHERE id = ? AND status = 'started'");
    $upd->execute([$result['ref'], $now, $payment['id']]);
    if ($upd->rowCount() === 0) {
        return false;
    }
    db()->prepare("UPDATE contracts SET payment_status = 'held', updated_at = ? WHERE id = ? AND payment_status = 'awaiting'")->execute([$now, $payment['contract_id']]);
    $c = db()->prepare('SELECT * FROM contracts WHERE id = ?');
    $c->execute([$payment['contract_id']]);
    $contract = $c->fetch();
    if ($contract) {
        post_message((int)$contract['thread_id'], (int)$contract['client_id'], 'The client paid ' . format_money((int)$payment['amount']) . ' to Pamsika. It is held safely and released to the creator when the contract is closed.', 'event');
        $creator = find_user((int)$contract['creator_id']);
        if ($creator) {
            send_mail($creator['email'], "“{$contract['title']}” is funded", "Hi " . explode(' ', $creator['display_name'])[0] . ",\n\nThe client has paid for “{$contract['title']}”. Pamsika holds the money and releases it to you when the contract is closed.\n\n" . site_url('/account/messages/?t=' . $contract['thread_id']) . "\n\nThe Pamsika team\n");
        }
    }
    audit('payment_held', ['payment' => (int)$payment['id'], 'contract' => (int)$payment['contract_id']]);
    return true;
}
