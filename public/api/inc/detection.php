<?php
/**
 * Off-platform deal detection.
 *
 * Every message, proposal, job post and profile bio is scanned for signs that people are
 * trying to take the work or the payment away from Pamsika: phone numbers (Malawi and
 * international, also when written with spaces, dots or words), emails, chat-app links,
 * and payment or "let's go direct" talk in English and Chichewa.
 *
 * What it does with a hit:
 *  - contact details in a message are masked before the other person sees them, and the
 *    sender is told why (the original is kept for moderators);
 *  - the hit is stored as a signal with a score and its reasons;
 *  - when someone's signals add up (or anyone reports them), a case opens in /admin.
 * It never bans or suspends anyone by itself. A person decides every outcome.
 *
 * An optional AI second opinion (detection.ai_check, off by default) can add a short verdict
 * to high-scoring signals to help the moderator. It never changes the score or the outcome.
 */
declare(strict_types=1);

const CASE_THRESHOLD = 10;      // signal points within 30 days that open a case
const MASK = '[contact details hidden by Pamsika]';

/** Words people use to write digits, so "zero nine nine…" still counts. */
const NUMBER_WORDS = ['zero' => '0', 'oh' => '0', 'one' => '1', 'two' => '2', 'three' => '3', 'four' => '4', 'five' => '5', 'six' => '6', 'seven' => '7', 'eight' => '8', 'nine' => '9',
    'ziro' => '0', 'chimodzi' => '1', 'ziwiri' => '2', 'zitatu' => '3', 'zinayi' => '4', 'zisanu' => '5'];

/**
 * Phrases, each with a weight and a reason a moderator can read. Lower-cased, matched on word boundaries.
 * @var array<string, array{int, string}>
 */
const RISK_PHRASES = [
    // Moving the conversation
    'whatsapp' => [4, 'mentions WhatsApp'], 'whats app' => [4, 'mentions WhatsApp'], 'watsap' => [4, 'mentions WhatsApp'], 'wasap' => [4, 'mentions WhatsApp'],
    'telegram' => [4, 'mentions Telegram'], 'signal app' => [3, 'mentions Signal'], 'messenger' => [2, 'mentions Messenger'],
    'call me' => [3, 'asks to be called'], 'text me' => [3, 'asks to be texted'], 'my number' => [4, 'offers a phone number'], 'my contact' => [3, 'offers contact details'],
    'inbox me' => [3, 'asks to move to a private inbox'], 'dm me' => [3, 'asks to move to direct messages'], 'email me' => [3, 'asks to be emailed'], 'my email' => [3, 'offers an email'],
    'reach me on' => [3, 'offers another way to talk'], 'talk outside' => [5, 'asks to talk outside Pamsika'],
    // Taking the deal or the money away
    'outside pamsika' => [6, 'suggests working outside Pamsika'], 'off pamsika' => [6, 'suggests working outside Pamsika'], 'off the platform' => [6, 'suggests leaving the platform'],
    'off platform' => [6, 'suggests leaving the platform'], 'outside the platform' => [6, 'suggests leaving the platform'], 'directly to me' => [5, 'asks for direct payment'],
    'pay me directly' => [7, 'asks for direct payment'], 'pay directly' => [6, 'asks for direct payment'], 'direct payment' => [5, 'asks for direct payment'],
    'avoid the fee' => [7, 'wants to avoid Pamsika fees'], 'avoid fees' => [7, 'wants to avoid Pamsika fees'], 'no fees' => [4, 'talks about avoiding fees'], 'save the fee' => [7, 'wants to avoid Pamsika fees'],
    'cheaper outside' => [7, 'offers a cheaper price outside Pamsika'], 'deal privately' => [6, 'suggests a private deal'], 'private deal' => [6, 'suggests a private deal'],
    'skip the fee' => [7, 'wants to avoid Pamsika fees'], 'skip the fees' => [7, 'wants to avoid Pamsika fees'], 'skip the site fee' => [7, 'wants to avoid Pamsika fees'],
    'skip the site fees' => [7, 'wants to avoid Pamsika fees'], 'skip fees' => [7, 'wants to avoid Pamsika fees'], 'site fees' => [3, 'talks about avoiding fees'], 'without the fee' => [6, 'wants to avoid Pamsika fees'],
    'without pamsika' => [6, 'suggests working outside Pamsika'], 'not through pamsika' => [6, 'suggests working outside Pamsika'], 'not on pamsika' => [5, 'suggests working outside Pamsika'],
    'pay me on' => [6, 'asks for direct payment'], 'pay me via' => [6, 'asks for direct payment'], 'pay me through' => [5, 'asks for direct payment'], 'send the money to' => [6, 'asks for direct payment'],
    // Money asked of creators up front: the usual fake-job scam
    'registration fee' => [8, 'asks for a fee up front'], 'application fee' => [8, 'asks for a fee up front'], 'joining fee' => [8, 'asks for a fee up front'],
    'processing fee' => [7, 'asks for a fee up front'], 'training fee' => [7, 'asks for a fee up front'], 'pay to apply' => [8, 'asks for a fee up front'], 'pay before you start' => [7, 'asks for a fee up front'],
    'refundable deposit' => [7, 'asks for a fee up front'], 'deposit to secure' => [7, 'asks for a fee up front'],
    'airtel money' => [4, 'mentions Airtel Money'], 'mpamba' => [4, 'mentions TNM Mpamba'], 'bank transfer' => [3, 'mentions a bank transfer'], 'bank details' => [4, 'asks for bank details'],
    'account number' => [4, 'mentions an account number'], 'cash' => [2, 'mentions cash'], 'mobile money' => [3, 'mentions mobile money'], 'paypal' => [3, 'mentions PayPal'], 'western union' => [4, 'mentions Western Union'],
    // Chichewa
    'nambala yanga' => [5, 'offers a phone number (Chichewa)'], 'ndiyimbireni' => [4, 'asks to be called (Chichewa)'], 'ndiyimbire' => [4, 'asks to be called (Chichewa)'],
    'tumizani ndalama' => [5, 'asks for money to be sent (Chichewa)'], 'ndalama mwachindunji' => [6, 'asks for direct payment (Chichewa)'], 'kunja kwa pamsika' => [6, 'suggests working outside Pamsika (Chichewa)'],
];

/**
 * Score a piece of text.
 * @return array{score:int, reasons:string[], masked:string, contact:bool}
 */
function scan_text(string $text): array
{
    $score = 0;
    $reasons = [];
    $masked = $text;
    $contact = false;
    $lower = mb_strtolower($text, 'UTF-8');

    // 1. Emails, including "name at gmail dot com".
    $email = '/[a-z0-9._%+-]+\s*(?:@|\(at\)|\[at\]|\sat\s)\s*[a-z0-9-]+\s*(?:\.|\(dot\)|\[dot\]|\sdot\s)\s*[a-z]{2,}(?:\s*(?:\.|\sdot\s)\s*[a-z]{2,})?/i';
    if (preg_match_all($email, $masked, $m)) {
        $score += 8;
        $reasons[] = 'shares an email address';
        $contact = true;
        $masked = (string)preg_replace($email, MASK, $masked);
        // "name dot surname at gmail dot com" can match in two pieces; fold the rest into the mask.
        $masked = (string)preg_replace('/' . preg_quote(MASK, '/') . '\s*(?:@|at)\s*[a-z0-9-]+\s*(?:\.|\sdot\s)\s*[a-z]{2,}/i', MASK, $masked);
    }

    // 2. Chat-app and contact links.
    $links = '#(?:https?://)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|t\.me|telegram\.me|m\.me|signal\.me|linktr\.ee)/\S*#i';
    if (preg_match($links, $masked)) {
        $score += 8;
        $reasons[] = 'shares a chat-app link';
        $contact = true;
        $masked = (string)preg_replace($links, MASK, $masked);
    }

    // 3. Phone numbers: digits with any separators, 9+ digits, or Malawi prefixes. Number words count too.
    $digitsOnly = static fn(string $s) => preg_replace('/\D/', '', $s);
    $phone = '/(?<![\w])(?:\+|00)?\d(?:[\s.\-\/()]{0,3}\d){8,14}(?![\w])/';
    if (preg_match_all($phone, $masked, $m)) {
        foreach ($m[0] as $hit) {
            $d = $digitsOnly($hit);
            // Malawi mobiles: 088/099/098/031 + 7 digits, or +265 8/9/3…; or any 10–15 digit run.
            if (preg_match('/^(?:265|0)?(?:88|99|98|89|31|33|85)\d{7}$/', $d) || strlen($d) >= 10) {
                $score += 9;
                $reasons[] = 'shares a phone number';
                $contact = true;
                $masked = str_replace($hit, MASK, $masked);
            }
        }
    }
    $words = implode('|', array_keys(NUMBER_WORDS));
    if (preg_match_all('/(?:\b(?:' . $words . ')\b[\s,.-]*){7,}/i', $lower, $m)) {
        $score += 9;
        $reasons[] = 'spells out a phone number in words';
        $contact = true;
        foreach ($m[0] as $hit) {
            $masked = (string)preg_replace('/' . preg_quote(trim($hit), '/') . '/i', MASK, $masked, 1);
        }
    }

    // 4. Phrases.
    $seen = [];
    foreach (RISK_PHRASES as $phrase => [$weight, $why]) {
        if (preg_match('/(?<![a-z])' . preg_quote($phrase, '/') . '(?![a-z])/u', $lower) && !isset($seen[$why])) {
            $score += $weight;
            $reasons[] = $why;
            $seen[$why] = true;
        }
    }
    // Talk about money alongside talk about leaving is worse than either alone.
    $leaving = (bool)array_intersect($reasons, ['suggests working outside Pamsika', 'suggests leaving the platform', 'mentions WhatsApp', 'asks to be called', 'offers a phone number', 'shares a phone number']);
    $paying = (bool)array_intersect($reasons, ['asks for direct payment', 'mentions Airtel Money', 'mentions TNM Mpamba', 'mentions a bank transfer', 'asks for bank details', 'mentions mobile money', 'wants to avoid Pamsika fees']);
    if ($leaving && $paying) {
        $score += 5;
        $reasons[] = 'combines leaving Pamsika with payment';
    }
    return ['score' => $score, 'reasons' => array_values(array_unique($reasons)), 'masked' => $masked, 'contact' => $contact];
}

/** Store a signal and open or update a case when someone's recent signals add up. Returns the case id, if any. */
function record_signal(int $userId, string $source, ?int $sourceId, array $scan, string $excerpt, ?int $reportedBy = null): ?int
{
    if ($scan['score'] <= 0 && $reportedBy === null) {
        return null;
    }
    $now = now_utc();
    $ai = $scan['score'] >= 8 ? ai_second_opinion($excerpt) : null;
    db()->prepare('INSERT INTO trust_signals (user_id, source, source_id, score, reasons, excerpt, ai_verdict, reported_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([$userId, $source, $sourceId, $scan['score'], json_encode($scan['reasons']), mb_substr($excerpt, 0, 600, 'UTF-8'), $ai, $reportedBy, $now]);
    $signalId = (int)db()->lastInsertId();

    $since = gmdate('Y-m-d H:i:s', time() - 30 * 86400);
    $stmt = db()->prepare('SELECT COALESCE(SUM(score), 0) FROM trust_signals WHERE user_id = ? AND created_at >= ?');
    $stmt->execute([$userId, $since]);
    $total = (int)$stmt->fetchColumn();
    if ($total < CASE_THRESHOLD && $reportedBy === null) {
        return null;
    }
    $stmt = db()->prepare("SELECT id FROM trust_cases WHERE user_id = ? AND status = 'open'");
    $stmt->execute([$userId]);
    $caseId = $stmt->fetchColumn();
    if ($caseId === false) {
        db()->prepare("INSERT INTO trust_cases (user_id, status, score, opened_at, updated_at) VALUES (?, 'open', ?, ?, ?)")->execute([$userId, $total, $now, $now]);
        $caseId = (int)db()->lastInsertId();
        // Attach this user's recent signals so the moderator sees the whole pattern.
        db()->prepare('UPDATE trust_signals SET case_id = ? WHERE user_id = ? AND case_id IS NULL AND created_at >= ?')->execute([$caseId, $userId, $since]);
        audit('trust_case_opened', ['case' => $caseId, 'user' => $userId, 'score' => $total]);
        $to = pamsika_config()['notify']['to'] ?? '';
        if ($to) {
            send_mail($to, 'A Creative Market trust case needs a decision', "A case opened for an account with {$total} risk points in the last 30 days.\n\nReview it: " . site_url('/admin/#trust') . "\n");
        }
    } else {
        db()->prepare('UPDATE trust_signals SET case_id = ? WHERE id = ?')->execute([$caseId, $signalId]);
        db()->prepare('UPDATE trust_cases SET score = ?, updated_at = ? WHERE id = ?')->execute([$total, $now, $caseId]);
    }
    return (int)$caseId;
}

/**
 * Optional: ask Claude whether a flagged message is trying to move work or payment off Pamsika.
 * Off unless detection.ai_check is true and detection.anthropic_api_key is set. Returns a short
 * verdict for the moderator, or null. Failures are silent: rules alone still work.
 */
function ai_second_opinion(string $text): ?string
{
    $cfg = pamsika_config()['detection'] ?? [];
    if (empty($cfg['ai_check']) || empty($cfg['anthropic_api_key']) || !function_exists('curl_init')) {
        return null;
    }
    $schema = ['type' => 'object', 'additionalProperties' => false, 'required' => ['off_platform', 'confidence', 'reason'], 'properties' => [
        'off_platform' => ['type' => 'boolean'],
        'confidence' => ['type' => 'string', 'enum' => ['low', 'medium', 'high']],
        'reason' => ['type' => 'string'],
    ]];
    $body = [
        'model' => $cfg['ai_model'] ?? 'claude-opus-5-6',
        'max_tokens' => 2000,
        'output_config' => ['effort' => 'low', 'format' => ['type' => 'json_schema', 'schema' => $schema]],
        'system' => 'You help moderators of Pamsika, a Malawian creative marketplace where clients hire creators and must keep messages, contracts and payment on the platform. Judge whether the message tries to move the conversation, the work or the payment off Pamsika (sharing contact details, asking for direct or mobile-money payment, offering a cheaper price outside). Ordinary talk about the project, prices on Pamsika or delivery files is fine. Reply with one short reason a moderator can read in a few seconds.',
        'messages' => [['role' => 'user', 'content' => "Message:\n<message>\n" . mb_substr($text, 0, 2000, 'UTF-8') . "\n</message>"]],
    ];
    $ch = curl_init('https://api.anthropic.com/v1/messages');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_POSTFIELDS => json_encode($body),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'x-api-key: ' . $cfg['anthropic_api_key'], 'anthropic-version: 2026-10-21']]);
    $raw = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    $res = is_string($raw) ? json_decode($raw, true) : null;
    if ($status !== 200 || !is_array($res) || ($res['stop_reason'] ?? '') !== 'end_turn') {
        error_log('Pamsika: AI second opinion unavailable (HTTP ' . $status . ', ' . ($res['stop_reason'] ?? 'no response') . ')');
        return null;
    }
    foreach ($res['content'] ?? [] as $block) {
        if (($block['type'] ?? '') === 'text') {
            $v = json_decode($block['text'], true);
            if (is_array($v) && isset($v['off_platform'], $v['confidence'], $v['reason'])) {
                return mb_substr(($v['off_platform'] ? 'Likely off-platform' : 'Probably fine') . " ({$v['confidence']}): " . $v['reason'], 0, 400, 'UTF-8');
            }
        }
    }
    return null;
}
