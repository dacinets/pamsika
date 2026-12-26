<?php
/** GET /jobs/{id}/ (rewritten here) — one job, public, with a way to propose. */
declare(strict_types=1);
require __DIR__ . '/_shell.php';
require_once __DIR__ . '/../inc/market.php';
require_method('GET', 'HEAD');
$id = (int)($_GET['id'] ?? 0);
$stmt = db()->prepare("SELECT j.*, u.display_name AS client_name, u.created_at AS client_joined, u.status AS client_status,
    (SELECT COUNT(*) FROM proposals p WHERE p.job_id = j.id AND p.status <> 'withdrawn') AS proposals,
    (SELECT COUNT(*) FROM contracts c WHERE c.client_id = j.client_id AND c.status = 'completed') AS hires
    FROM jobs j JOIN users u ON u.id = j.client_id WHERE j.id = ? AND j.status IN ('open', 'closed', 'filled')");
$stmt->execute([$id]);
$j = $stmt->fetch();
if (!$j || $j['client_status'] !== 'active') {
    render_page(404, 'Job not found', 'This job does not exist or is no longer listed.', '/jobs/', '<section class="container cw-empty"><p class="eyebrow">Open jobs</p><h1>We couldn’t find that job.</h1><p class="lead">It may have been filled or taken down.</p><p><a class="button button-primary" href="/jobs/">See open jobs</a></p></section>');
}
$client = $j['org_name'] !== '' ? $j['org_name'] : $j['client_name'];
$open = $j['status'] === 'open';
$facts = [
    ['Budget', budget_label($j)],
    ['Discipline', $j['discipline']],
    ['Where', $j['remote'] ? 'Remote' . ($j['location'] ? ' or ' . $j['location'] : '') : ($j['location'] ?: 'On site')],
    ['Needed by', $j['deadline'] ? gmdate('j F Y', strtotime($j['deadline'])) : 'Flexible'],
    ['Proposals', (string)(int)$j['proposals']],
];
$dl = '';
foreach ($facts as [$k, $v]) {
    $dl .= '<div><dt>' . e($k) . '</dt><dd>' . e($v) . '</dd></div>';
}
$html = '<article class="jd container">'
    . '<a class="cp-back" href="/jobs/?d=' . e(discipline_slug($j['discipline'])) . '">' . e($j['discipline']) . ' jobs</a>'
    . '<header class="jd-head"><h1>' . e($j['title']) . '</h1><p class="jd-client">Posted by <b>' . e($client) . '</b> · ' . e(gmdate('j M Y', strtotime($j['created_at']))) . ((int)$j['hires'] > 0 ? ' · ' . (int)$j['hires'] . ' completed hire' . ((int)$j['hires'] === 1 ? '' : 's') . ' on Pamsika' : '') . '</p></header>'
    . '<div class="jd-grid"><div class="jd-body">' . nl2br(e($j['description'])) . '</div>'
    . '<aside class="jd-side"><dl>' . $dl . '</dl>'
    . ($open ? '<a class="button button-primary" href="/account/propose/?job=' . (int)$j['id'] . '">Send a proposal</a>' : '<p class="jd-closed">' . ($j['status'] === 'filled' ? 'This job has been filled.' : 'This job is no longer taking proposals.') . '</p>')
    . '<p class="cp-safe">Free for creators. Keep messages, the contract and payment on Pamsika: work agreed outside it is not covered, and sharing contact details can get an account suspended.</p></aside></div>'
    . '</article>';
render_page(200, $j['title'], mb_substr(preg_replace('/\s+/', ' ', "{$j['discipline']} job from {$client}. {$j['description']}"), 0, 155, 'UTF-8'), '/jobs/' . (int)$j['id'] . '/', $html);
