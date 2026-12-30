<?php
/** GET /creators/ (rewritten here by .htaccess) — the Creators' Work wall, newest approved work first. */
declare(strict_types=1);
require __DIR__ . '/_shell.php';
require_method('GET', 'HEAD');

$bySlug = [];
foreach (MARKET_SERVICES as $name) {
    $bySlug[discipline_slug($name)] = $name;
}
$slug = is_string($_GET['d'] ?? null) ? $_GET['d'] : '';
$discipline = $bySlug[$slug] ?? null;
$page = max(1, min(200, (int)($_GET['page'] ?? 1)));
$per = 36;

$where = "w.status = 'approved' AND p.user_id IN (SELECT p.user_id " . PUBLIC_CREATOR_SQL . ')';
$args = [];
if ($discipline) {
    $where .= ' AND w.discipline = ?';
    $args[] = $discipline;
}
$total = db()->prepare("SELECT COUNT(*) FROM work_items w JOIN creator_profiles p ON p.user_id = w.user_id WHERE {$where}");
$total->execute($args);
$total = (int)$total->fetchColumn();
$stmt = db()->prepare("SELECT w.*, p.handle, u.display_name FROM work_items w JOIN creator_profiles p ON p.user_id = w.user_id JOIN users u ON u.id = w.user_id
    WHERE {$where} ORDER BY w.reviewed_at DESC, w.id DESC LIMIT {$per} OFFSET " . (($page - 1) * $per));
$stmt->execute($args);
$rows = $stmt->fetchAll();

$creators = (int)db()->query('SELECT COUNT(*) ' . PUBLIC_CREATOR_SQL)->fetchColumn();
$counts = [];
foreach (db()->query("SELECT w.discipline, COUNT(*) AS n FROM work_items w JOIN creator_profiles p ON p.user_id = w.user_id WHERE w.status = 'approved' AND p.user_id IN (SELECT p.user_id " . PUBLIC_CREATOR_SQL . ') GROUP BY w.discipline')->fetchAll() as $r) {
    $counts[$r['discipline']] = (int)$r['n'];
}

$filters = '<a href="/creators/"' . (!$discipline ? ' aria-current="page"' : '') . '>All work<sup>' . array_sum($counts) . '</sup></a>';
foreach (MARKET_SERVICES as $name) {
    if (!empty($counts[$name])) {
        $filters .= '<a href="/creators/?d=' . e(discipline_slug($name)) . '"' . ($discipline === $name ? ' aria-current="page"' : '') . '>' . e($name) . '<sup>' . $counts[$name] . '</sup></a>';
    }
}

$tiles = '';
foreach ($rows as $w) {
    $tiles .= work_tile($w, ['handle' => $w['handle'], 'name' => $w['display_name']]);
}
$pager = '';
if ($total > $per) {
    $q = $discipline ? 'd=' . e($slug) . '&amp;' : '';
    $pager = '<nav class="cw-pager" aria-label="More work">'
        . ($page > 1 ? '<a class="button button-secondary" href="/creators/?' . $q . 'page=' . ($page - 1) . '">Newer</a>' : '<span></span>')
        . '<span>Page ' . $page . ' of ' . (int)ceil($total / $per) . '</span>'
        . ($page * $per < $total ? '<a class="button button-secondary" href="/creators/?' . $q . 'page=' . ($page + 1) . '">Older</a>' : '<span></span>')
        . '</nav>';
}

$intro = $creators === 0
    ? 'The wall fills as creators join. Every piece is made by the person who shows it, and a person at Pamsika checks each one before it appears.'
    : 'New work from ' . $creators . ' creator' . ($creators === 1 ? '' : 's') . ' across Malawi and beyond. Every piece is made by the person who shows it, and checked by us before it appears.';
$body = $rows
    ? '<div class="cw-wall">' . $tiles . '</div>' . $pager
    : '<div class="cw-empty-wall"><p>' . ($discipline ? 'No approved work in ' . e($discipline) . ' yet.' : 'The first pieces are being reviewed now.') . '</p><a class="button button-primary" href="/account/sign-up/">Show your work here</a></div>';

$html = '<section class="cw-head container">'
    . '<p class="eyebrow">Creative Market</p>'
    . '<h1 class="cw-title"><span>Creators’</span> <span>Work</span></h1>'
    . '<div class="cw-intro"><p class="lead">' . e($intro) . '</p><div class="cw-actions"><a class="button button-primary" href="/account/sign-up/">Join free as a creator</a><a class="text-link" href="/creative-market/request/">Hire a creator</a></div></div>'
    . '</section>'
    . ($counts ? '<nav class="cw-filters container" aria-label="Filter by discipline">' . $filters . '</nav>' : '')
    . '<section class="container cw-body" aria-label="' . e($discipline ?? 'All work') . '">' . $body . '</section>';

render_page(200, $discipline ? "{$discipline} · Creators’ Work" : 'Creators’ Work',
    'Photography, film, design, sound and more from independent creators on Pamsika Creative Market.',
    '/creators/' . ($discipline ? '?d=' . $slug : ''), $html, $rows && $rows[0]['kind'] === 'image' ? storage_url($rows[0]['file_key']) : '/og/default.jpg',
    ['@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => 'Creators’ Work', 'url' => site_url('/creators/'), 'isPartOf' => ['@type' => 'WebSite', 'name' => 'Pamsika', 'url' => site_url('/')]]);
