<?php
/** GET /creators/{handle}/ (rewritten here by .htaccess) — one creator's public profile. */
declare(strict_types=1);
require __DIR__ . '/_shell.php';
require_method('GET', 'HEAD');

$handle = strtolower(is_string($_GET['handle'] ?? null) ? $_GET['handle'] : '');
if (!preg_match('/^[a-z0-9-]{3,30}$/', $handle)) {
    not_found_page();
}
$stmt = db()->prepare('SELECT p.*, u.display_name, u.created_at AS joined ' . PUBLIC_CREATOR_SQL . ' AND p.handle = ?');
$stmt->execute([$handle]);
$c = $stmt->fetch();
if (!$c) {
    not_found_page();
}
$work = db()->prepare("SELECT * FROM work_items WHERE user_id = ? AND status = 'approved' ORDER BY sort, reviewed_at DESC");
$work->execute([$c['user_id']]);
$work = $work->fetchAll();

$name = $c['display_name'];
$first = explode(' ', $name)[0];
$disciplines = json_list($c['disciplines']);
$links = json_list($c['links']);
$avatar = storage_url($c['avatar_key']);
$initials = implode('', array_map(static fn($p) => mb_substr($p, 0, 1, 'UTF-8'), array_slice(preg_split('/\s+/', trim($name)) ?: [], 0, 2)));

$linkHtml = '';
foreach ($links as $url) {
    $host = preg_replace('#^www\.#', '', (string)parse_url($url, PHP_URL_HOST));
    $linkHtml .= '<li><a href="' . e($url) . '" rel="nofollow ugc noopener" target="_blank">' . e($host) . '</a></li>';
}
$tiles = '';
foreach ($work as $w) {
    $tiles .= work_tile($w, null, true);
}

$html = '<article class="cp">'
    . '<header class="cp-head container">'
    . '<a class="cp-back" href="/creators/">Creators’ Work</a>'
    . '<div class="cp-id">'
    . ($avatar ? '<img class="cp-avatar" src="' . e($avatar) . '" alt="" width="160" height="160">' : '<span class="cp-avatar cp-initials" aria-hidden="true">' . e(mb_strtoupper($initials, 'UTF-8')) . '</span>')
    . '<div><h1>' . e($name) . '</h1><p class="cp-headline">' . e($c['headline']) . '</p>'
    . '<p class="cp-facts">' . ($c['location'] ? '<span>' . e($c['location']) . '</span>' : '') . '<span class="cp-avail' . ($c['available'] ? ' is-on' : '') . '">' . ($c['available'] ? 'Taking new work' : 'Not taking new work right now') . '</span></p></div>'
    . '</div>'
    . '<aside class="cp-side">'
    . '<ul class="cp-disc">' . implode('', array_map(static fn($d) => '<li><a href="/creators/?d=' . e(discipline_slug($d)) . '">' . e($d) . '</a></li>', $disciplines)) . '</ul>'
    . ($c['available'] ? '<a class="button button-primary" href="/creative-market/request/?creator=' . e($c['handle']) . '">Hire ' . e($first) . ' through Pamsika</a>' : '')
    . '<p class="cp-safe">Agree the work, messages and payment on Pamsika. It keeps both sides protected.</p>'
    . '</aside>'
    . '</header>'
    . ($c['bio'] || $linkHtml ? '<section class="cp-about container">' . ($c['bio'] ? '<div class="cp-bio">' . nl2br(e($c['bio'])) . '</div>' : '') . ($linkHtml ? '<ul class="cp-links" aria-label="Elsewhere">' . $linkHtml . '</ul>' : '') . '</section>' : '')
    . '<section class="cp-work container" aria-label="Work by ' . e($name) . '"><h2 class="cp-work-h">Work <sup>' . count($work) . '</sup></h2><div class="cp-grid">' . $tiles . '</div></section>'
    . '</article>';

$firstImage = null;
foreach ($work as $w) {
    if ($w['kind'] === 'image') {
        $firstImage = storage_url($w['file_key']);
        break;
    }
}
render_page(200, "{$name} · {$c['headline']}", mb_substr(trim("{$name}, {$c['headline']}" . ($c['location'] ? " in {$c['location']}" : '') . '. ' . ($c['bio'] ?? '')), 0, 155, 'UTF-8'),
    '/creators/' . $c['handle'] . '/', $html, $firstImage ?? ($avatar ?: '/og/default.jpg'),
    ['@context' => 'https://schema.org', '@type' => 'ProfilePage', 'mainEntity' => ['@type' => 'Person', 'name' => $name, 'description' => $c['headline'], 'url' => site_url('/creators/' . $c['handle'] . '/'), 'image' => $avatar ?: null, 'knowsAbout' => $disciplines, 'sameAs' => $links, 'homeLocation' => $c['location'] ?: null]]);
