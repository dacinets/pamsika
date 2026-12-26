<?php
/**
 * Server-rendered pages inside the exported site shell (see app/(site)/creators-shell/page.tsx).
 * Everything printed from the database goes through e().
 */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/auth.php';
require_once __DIR__ . '/../inc/creators.php';

function e(?string $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

function discipline_slug(string $name): string
{
    return trim((string)preg_replace('/[^a-z0-9]+/', '-', strtolower($name)), '-');
}

/** Send a full HTML page and stop. $image is an absolute URL or a site path. */
function render_page(int $status, string $title, string $description, string $path, string $html, string $image = '/og/default.jpg', array $jsonLd = []): never
{
    $shellFile = dirname(__DIR__, 2) . '/creators-shell/index.html';
    $shell = is_file($shellFile) ? (string)file_get_contents($shellFile)
        : '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>__PM_TITLE__ | Pamsika</title><meta name="description" content="__PM_DESC__"><link rel="canonical" href="https://x/__pm_path__/"></head><body><main id="main"><div data-pm-slot=""><!--PM_SLOT--></div></main></body></html>';
    $abs = static fn(string $u) => preg_match('#^https?://#', $u) ? $u : site_url($u);
    $shell = preg_replace('#https?://[^"\s]*?/__pm_path__/#', e(site_url($path)), $shell);
    $shell = preg_replace('#https?://[^"\s]*?/__pm_image__#', e($abs($image)), $shell);
    $shell = str_replace(['__PM_TITLE__', '__PM_DESC__'], [e($title), e($description)], $shell);
    if ($jsonLd) {
        $html .= '<script type="application/ld+json">' . json_encode($jsonLd, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>';
    }
    if ($status !== 200) {
        $shell = preg_replace('#<meta name="robots"[^>]*>#', '', $shell);
        $shell = str_replace('</head>', '<meta name="robots" content="noindex"/></head>', $shell);
    }
    $out = str_replace('<!--PM_SLOT-->', $html, $shell);
    http_response_code($status);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: public, max-age=60');
    echo $out;
    exit;
}

function not_found_page(): never
{
    render_page(404, 'Creator not found', 'This creator page does not exist or is not public yet.', '/creators/',
        '<section class="container cw-empty"><p class="eyebrow">Creators\' Work</p><h1>We couldn’t find that creator.</h1><p class="lead">The page may have moved, or the profile is not public yet.</p><p><a class="button button-primary" href="/creators/">See all creators’ work</a></p></section>');
}

/** One tile on the wall or a profile. */
function work_tile(array $w, ?array $creator = null, bool $large = false): string
{
    $p = work_row_public($w);
    $media = '';
    $ratio = ($p['width'] && $p['height']) ? ' style="aspect-ratio:' . (int)$p['width'] . '/' . (int)$p['height'] . '"' : '';
    if ($p['kind'] === 'image') {
        $media = '<a class="cw-media" href="' . e($p['src']) . '" target="_blank" rel="noopener"' . $ratio . '><img src="' . e($large ? $p['src'] : $p['thumb']) . '" alt="' . e($p['title']) . '" loading="lazy" decoding="async"' . ($p['width'] ? ' width="' . (int)$p['width'] . '" height="' . (int)$p['height'] . '"' : '') . '></a>';
    } elseif ($p['kind'] === 'audio') {
        $cover = $w['thumb_key'] ? '<img src="' . e($p['thumb']) . '" alt="" loading="lazy" decoding="async">' : '<span class="cw-wave" aria-hidden="true">' . str_repeat('<i></i>', 28) . '</span>';
        $media = '<div class="cw-media cw-audio">' . $cover . '<audio controls preload="none" src="' . e($p['src']) . '" aria-label="Play ' . e($p['title']) . '"></audio></div>';
    } elseif ($p['video']) {
        $media = $large
            ? '<div class="cw-media cw-video"><iframe src="' . e($p['video']['embed']) . '" title="' . e($p['title']) . '" loading="lazy" allow="fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>'
            : '<a class="cw-media cw-video-link" href="' . e($creator ? '/creators/' . $creator['handle'] . '/#work-' . $p['id'] : $p['video']['watch']) . '"><span class="cw-play" aria-hidden="true"></span><span class="cw-video-title">' . e($p['title']) . '</span></a>';
    }
    $by = $creator ? '<a class="cw-by" href="/creators/' . e($creator['handle']) . '/">' . e($creator['name']) . '</a>' : '';
    $meta = '<span class="cw-disc">' . e($p['discipline']) . '</span>' . ($p['client'] ? '<span class="cw-client">for ' . e($p['client']) . '</span>' : '');
    $desc = $large && $p['description'] !== '' ? '<p class="cw-desc">' . nl2br(e($p['description'])) . '</p>' : '';
    return '<figure class="cw-tile cw-' . e($p['kind']) . '" id="work-' . $p['id'] . '">' . $media . '<figcaption><b>' . e($p['title']) . '</b>' . $by . '<span class="cw-meta">' . $meta . '</span>' . $desc . '</figcaption></figure>';
}
