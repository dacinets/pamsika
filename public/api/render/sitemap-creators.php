<?php
/** GET /sitemap-creators.xml (rewritten here) — every public creator profile and open brief, for search engines. */
declare(strict_types=1);
require __DIR__ . '/_shell.php';
$rows = db()->query('SELECT p.handle, p.updated_at, (SELECT MAX(w.reviewed_at) FROM work_items w WHERE w.user_id = p.user_id AND w.status = \'approved\') AS work_at ' . PUBLIC_CREATOR_SQL . ' ORDER BY p.handle')->fetchAll();
header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');
echo '<?xml version="1.0" encoding="UTF-8"?>', "\n", '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', "\n";
echo '<url><loc>', e(site_url('/creators/')), '</loc><changefreq>daily</changefreq></url>', "\n";
foreach ($rows as $r) {
    $at = max((string)$r['updated_at'], (string)$r['work_at']);
    echo '<url><loc>', e(site_url('/creators/' . $r['handle'] . '/')), '</loc><lastmod>', e(substr($at, 0, 10)), '</lastmod></url>', "\n";
}
// Open briefs, so they can appear in search (and Google's job results, see JobPosting on each page).
echo '<url><loc>', e(site_url('/briefs/')), '</loc><changefreq>daily</changefreq></url>', "\n";
$jobs = db()->query("SELECT j.id, j.updated_at FROM jobs j JOIN users u ON u.id = j.client_id WHERE j.status = 'open' AND u.status = 'active' ORDER BY j.id DESC LIMIT 5000")->fetchAll();
foreach ($jobs as $j) {
    echo '<url><loc>', e(site_url('/briefs/' . (int)$j['id'] . '/')), '</loc><lastmod>', e(substr((string)$j['updated_at'], 0, 10)), '</lastmod></url>', "\n";
}
echo '</urlset>', "\n";
