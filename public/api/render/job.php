<?php
/** GET /briefs/{id}/ (rewritten here) — one brief, public, with a way to propose. */
declare(strict_types=1);
require __DIR__ . '/_shell.php';
require_once __DIR__ . '/../inc/market.php';
require_once __DIR__ . '/../inc/business.php';
require_method('GET', 'HEAD');
$id = (int)($_GET['id'] ?? 0);
$stmt = db()->prepare("SELECT j.*, u.display_name AS client_name, u.created_at AS client_joined, u.status AS client_status,
    (SELECT COUNT(*) FROM proposals p WHERE p.job_id = j.id AND p.status <> 'withdrawn') AS proposals,
    (SELECT COUNT(*) FROM contracts c WHERE c.client_id = j.client_id AND c.status = 'completed') AS hires
    FROM jobs j JOIN users u ON u.id = j.client_id WHERE j.id = ? AND j.status IN ('open', 'closed', 'filled')");
$stmt->execute([$id]);
$j = $stmt->fetch();
if (!$j || $j['client_status'] !== 'active') {
    render_page(404, 'Brief not found', 'This brief does not exist or is no longer listed.', '/briefs/', '<section class="container cw-empty"><p class="eyebrow">Open briefs</p><h1>We couldn’t find that brief.</h1><p class="lead">It may have been filled or taken down.</p><p><a class="button button-primary" href="/briefs/">See open briefs</a></p></section>');
}
$biz = business_public((int)$j['client_id']);
$client = $j['org_name'] !== '' ? $j['org_name'] : ($biz['name'] ?? $j['client_name']);
// The business's own description, when it has filled one in: creators decide faster when they know who is hiring.
$about = '';
if ($biz && ($biz['about'] !== '' || $biz['logo'] !== '' || $biz['sector'] !== '')) {
    $meta = implode(' · ', array_filter([$biz['sector'], $biz['location']]));
    $about = '<section class="jd-biz" aria-label="About the business">'
        . '<header>' . ($biz['logo'] ? '<img src="' . e($biz['logo']) . '" alt="" width="64" height="64" loading="lazy">' : '<span class="jd-biz-ini" aria-hidden="true">' . e(mb_strtoupper(mb_substr($biz['name'], 0, 1, 'UTF-8'), 'UTF-8')) . '</span>')
        . '<div><p class="eyebrow">About the business</p><h2>' . e($biz['name']) . '</h2>' . ($meta ? '<p>' . e($meta) . '</p>' : '') . '</div></header>'
        . ($biz['about'] !== '' ? '<p class="jd-biz-about">' . nl2br(e($biz['about'])) . '</p>' : '')
        . ($biz['website'] ? '<a class="jd-biz-web" href="' . e($biz['website']) . '" rel="nofollow ugc noopener" target="_blank">' . e(preg_replace('#^https://(www\.)?#', '', rtrim($biz['website'], '/'))) . '</a>' : '')
        . '</section>';
}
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
    . '<a class="cp-back" href="/briefs/?d=' . e(discipline_slug($j['discipline'])) . '">' . e($j['discipline']) . ' briefs</a>'
    . '<header class="jd-head"><h1>' . e($j['title']) . '</h1><p class="jd-client">Posted by <b>' . e($client) . '</b> · ' . e(gmdate('j M Y', strtotime($j['created_at']))) . ((int)$j['hires'] > 0 ? ' · ' . (int)$j['hires'] . ' completed hire' . ((int)$j['hires'] === 1 ? '' : 's') . ' on Pamsika' : '') . '</p></header>'
    . '<div class="jd-grid"><div class="jd-main"><div class="jd-body">' . nl2br(e($j['description'])) . '</div>' . $about . '</div>'
    . '<aside class="jd-side"><dl>' . $dl . '</dl>'
    . ($open ? '<a class="button button-primary" href="/account/propose/?job=' . (int)$j['id'] . '">Send a proposal</a>' : '<p class="jd-closed">' . ($j['status'] === 'filled' ? 'This brief has been filled.' : 'This brief is no longer taking proposals.') . '</p>')
    . '<p class="cp-safe">Free for creators. Keep messages, the contract and payment on Pamsika: work agreed outside it is not covered, and sharing contact details can get an account suspended.</p></aside></div>'
    . '</article>';
// JobPosting structured data for open briefs (Google's job results and AI assistants). Closed briefs drop it.
$jsonLd = [];
if ($open) {
    $org = ['@type' => 'Organization', 'name' => $client];
    if ($biz && $biz['website']) {
        $org['sameAs'] = $biz['website'];
    }
    if ($biz && $biz['logo']) {
        $org['logo'] = preg_match('#^https?://#', $biz['logo']) ? $biz['logo'] : site_url($biz['logo']);
    }
    $jsonLd = [
        '@context' => 'https://schema.org', '@type' => 'JobPosting',
        'title' => $j['title'], 'description' => nl2br(e($j['description'])),
        'datePosted' => gmdate('Y-m-d', strtotime($j['created_at'])),
        'employmentType' => 'CONTRACTOR', 'hiringOrganization' => $org, 'directApply' => true,
        'identifier' => ['@type' => 'PropertyValue', 'name' => 'Pamsika', 'value' => 'job-' . (int)$j['id']],
        'industry' => $j['discipline'], 'url' => site_url('/briefs/' . (int)$j['id'] . '/'),
    ];
    if ($j['deadline']) {
        $jsonLd['validThrough'] = $j['deadline'] . 'T23:59:59+02:00';
    }
    if ($j['location'] !== '') {
        $jsonLd['jobLocation'] = ['@type' => 'Place', 'address' => ['@type' => 'PostalAddress', 'addressLocality' => $j['location'], 'addressCountry' => 'MW']];
    }
    if ($j['remote']) {
        $jsonLd['jobLocationType'] = 'TELECOMMUTE';
        $jsonLd['applicantLocationRequirements'] = ['@type' => 'Country', 'name' => 'Malawi'];
    }
    if ($j['budget_type'] === 'hourly' && ($j['budget_min'] !== null || $j['budget_max'] !== null)) {
        $value = ['@type' => 'QuantitativeValue', 'unitText' => 'HOUR'];
        if ($j['budget_min'] !== null && $j['budget_max'] !== null && (int)$j['budget_min'] !== (int)$j['budget_max']) {
            $value += ['minValue' => (int)$j['budget_min'], 'maxValue' => (int)$j['budget_max']];
        } else {
            $value['value'] = (int)($j['budget_max'] ?? $j['budget_min']);
        }
        $jsonLd['baseSalary'] = ['@type' => 'MonetaryAmount', 'currency' => $j['currency'], 'value' => $value];
    }
}
render_page(200, $j['title'] . ' · ' . $j['discipline'] . ' brief', mb_substr(preg_replace('/\s+/', ' ', "{$j['discipline']} brief from {$client}. {$j['description']}"), 0, 155, 'UTF-8'), '/briefs/' . (int)$j['id'] . '/', $html, '/og/default.jpg', $jsonLd);
