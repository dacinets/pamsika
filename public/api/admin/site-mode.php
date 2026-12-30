<?php
/**
 * GET  /api/admin/site-mode.php — the switch, the preview link, and a preview cookie for this admin.
 * POST {mode: live|coming-soon|maintenance} — flips the switch.
 * POST {resetPreview: true} — new preview link; old links stop working.
 */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/site-mode.php';
require_method('GET', 'POST');
$admin = require_admin();

$state = static function (): array {
    $key = site_pass_key();
    give_site_pass($key); // admins always see the real site
    return ['mode' => site_mode(), 'previewUrl' => site_url('/preview/' . $key . '/')];
};

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        json_response(200, $state());
    }
    $in = read_json_body();
    if (!empty($in['resetPreview'])) {
        reset_site_pass_key();
        audit('site_preview_reset', ['by' => $admin['id']]);
        json_response(200, $state());
    }
    $mode = (string)($in['mode'] ?? '');
    if (!in_array($mode, SITE_MODES, true)) {
        json_response(400, ['error' => 'Choose live, coming soon or maintenance.']);
    }
    $before = site_mode();
    set_site_mode($mode);
    if ($before !== $mode) {
        audit('site_mode_' . str_replace('-', '_', $mode), ['by' => $admin['id'], 'from' => $before]);
    }
    json_response(200, $state());
} catch (RuntimeException $e) {
    json_response(500, ['error' => $e->getMessage()]);
}
