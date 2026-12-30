<?php
/** GET /briefs/ (rewritten here) — open Creative Market briefs, newest first. */
declare(strict_types=1);
require __DIR__ . '/_shell.php';
require_once __DIR__ . '/../inc/market.php';
require_method('GET', 'HEAD');

$bySlug = [];
foreach (MARKET_SERVICES as $name) {
    $bySlug[discipline_slug($name)] = $name;
}
$slug = is_string($_GET['d'] ?? null) ? $_GET['d'] : '';
$discipline = $bySlug[$slug] ?? null;
$page = max(1, min(100, (int)($_GET['page'] ?? 1)));
$per = 25;
$where = "j.status = 'open' AND u.status = 'active'" . ($discipline ? ' AND j.discipline = ?' : '');
$args = $discipline ? [$discipline] : [];
$count = db()->prepare("SELECT COUNT(*) FROM jobs j JOIN users u ON u.id = j.client_id WHERE {$where}");
$count->execute($args);
$total = (int)$count->fetchColumn();
$stmt = db()->prepare("SELECT j.*, u.display_name AS client_name, (SELECT COUNT(*) FROM proposals p WHERE p.job_id = j.id AND p.status <> 'withdrawn') AS proposals
    FROM jobs j JOIN users u ON u.id = j.client_id WHERE {$where} ORDER BY j.created_at DESC LIMIT {$per} OFFSET " . (($page - 1) * $per));
$stmt->execute($args);
$rows = $stmt->fetchAll();
$counts = [];
foreach (db()->query("SELECT j.discipline, COUNT(*) AS n FROM jobs j JOIN users u ON u.id = j.client_id WHERE j.status = 'open' AND u.status = 'active' GROUP BY j.discipline")->fetchAll() as $r) {
    $counts[$r['discipline']] = (int)$r['n'];
}

$filters = '<a href="/briefs/"' . (!$discipline ? ' aria-current="page"' : '') . '>All briefs<sup>' . array_sum($counts) . '</sup></a>';
foreach (MARKET_SERVICES as $name) {
    if (!empty($counts[$name])) {
        $filters .= '<a href="/briefs/?d=' . e(discipline_slug($name)) . '"' . ($discipline === $name ? ' aria-current="page"' : '') . '>' . e($name) . '<sup>' . $counts[$name] . '</sup></a>';
    }
}
$list = '';
foreach ($rows as $j) {
    $client = $j['org_name'] !== '' ? $j['org_name'] : $j['client_name'];
    $excerpt = mb_substr(preg_replace('/\s+/', ' ', $j['description']), 0, 220, 'UTF-8');
    $list .= '<li class="jb-row"><a href="/briefs/' . (int)$j['id'] . '/">'
        . '<span class="jb-when">' . e(gmdate('j M', strtotime($j['created_at']))) . '</span>'
        . '<span class="jb-main"><b>' . e($j['title']) . '</b><span class="jb-excerpt">' . e($excerpt) . (mb_strlen($j['description'], 'UTF-8') > 220 ? '…' : '') . '</span>'
        . '<span class="jb-meta"><span>' . e($j['discipline']) . '</span><span>' . e($client) . '</span><span>' . e($j['remote'] ? 'Remote' . ($j['location'] ? ' or ' . $j['location'] : '') : ($j['location'] ?: 'On site')) . '</span>'
        . '<span>' . (int)$j['proposals'] . ' proposal' . ((int)$j['proposals'] === 1 ? '' : 's') . '</span></span></span>'
        . '<span class="jb-budget">' . e(budget_label($j)) . '</span></a></li>';
}
$pager = '';
if ($total > $per) {
    $q = $discipline ? 'd=' . e($slug) . '&amp;' : '';
    $pager = '<nav class="cw-pager" aria-label="More briefs">' . ($page > 1 ? '<a class="button button-secondary" href="/briefs/?' . $q . 'page=' . ($page - 1) . '">Newer</a>' : '<span></span>')
        . '<span>Page ' . $page . ' of ' . (int)ceil($total / $per) . '</span>' . ($page * $per < $total ? '<a class="button button-secondary" href="/briefs/?' . $q . 'page=' . ($page + 1) . '">Older</a>' : '<span></span>') . '</nav>';
}
$html = '<section class="cw-head container">'
    . '<p class="eyebrow">Creative Market</p>'
    . '<h1 class="cw-title"><span>Open</span> <span>Briefs</span></h1>'
    . '<div class="cw-intro"><p class="lead">Organisations post the work. Creators send proposals. Messages, the contract and the payment all stay on Pamsika, so both sides are covered.</p>'
    . '<p class="acct-guide-link">New to this? <a href="/creative-market/#guide-find-a-brief">Watch how to send a proposal (51 seconds)</a></p>'
    . '<div class="cw-actions"><a class="button button-primary" href="/account/briefs/new/">Post a brief</a><a class="text-link" href="/account/sign-up/">Join free as a creator</a></div></div>'
    . '</section>'
    . ($counts ? '<nav class="cw-filters container" aria-label="Filter by discipline">' . $filters . '</nav>' : '')
    . '<section class="container cw-body">' . ($rows ? '<ol class="jb-list">' . $list . '</ol>' . $pager
        : '<div class="cw-empty-wall"><p>' . ($discipline ? 'No open briefs in ' . e($discipline) . ' right now.' : 'No open briefs right now. The first ones are on their way.') . '</p><a class="button button-primary" href="/account/briefs/new/">Post the first brief</a></div>')
    . '</section>';
render_page(200, $discipline ? "{$discipline} briefs in Malawi · freelance work" : 'Creative briefs in Malawi · freelance work', 'Open creative briefs: freelance film, design, photography and writing work from businesses in Malawi and beyond. Free for creators: send a proposal on Pamsika.', '/briefs/' . ($discipline ? '?d=' . $slug : ''), $html);
