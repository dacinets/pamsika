<?php
/**
 * GET  /api/creator/work.php — your work samples, with their review status.
 * POST multipart {kind=image|audio, file, title, description, discipline, client, rights} — adds a sample.
 * POST multipart {kind=video, url, …} — adds a YouTube or Vimeo link (video files are not uploaded).
 * POST JSON {action:'update', id, title, description, discipline, client} — edits the words (sends it back for review).
 * POST JSON {action:'delete', id} — removes a sample and its files.
 * POST JSON {action:'order', ids:[…]} — sets the order on your profile.
 * Every new or edited sample waits for a person to approve it.
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('GET', 'POST');
$user = require_creator_account();
$uid = (int)$user['id'];

function my_work(int $uid): array
{
    $stmt = db()->prepare("SELECT * FROM work_items WHERE user_id = ? AND status <> 'removed' ORDER BY sort, id DESC");
    $stmt->execute([$uid]);
    return array_map(static fn($w) => work_row_public($w, true), $stmt->fetchAll());
}
function find_mine(int $uid, mixed $id): array
{
    $stmt = db()->prepare("SELECT * FROM work_items WHERE id = ? AND user_id = ? AND status <> 'removed'");
    $stmt->execute([(int)$id, $uid]);
    $row = $stmt->fetch();
    if (!$row) {
        json_response(404, ['error' => 'That sample was not found.']);
    }
    return $row;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    json_response(200, ['work' => my_work($uid), 'limit' => WORK_LIMIT_PER_CREATOR, 'disciplines' => MARKET_SERVICES]);
}
if (!find_profile($uid)) {
    json_response(409, ['error' => 'Save your profile first, then add work.']);
}

$isJson = str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json');
if ($isJson) {
    $in = read_json_body();
    $action = (string)($in['action'] ?? '');
    if ($action === 'delete') {
        $w = find_mine($uid, $in['id'] ?? 0);
        storage_delete($w['file_key']);
        storage_delete($w['thumb_key']);
        db()->prepare("UPDATE work_items SET status = 'removed', file_key = NULL, thumb_key = NULL, updated_at = ? WHERE id = ?")->execute([now_utc(), $w['id']]);
        audit('work_deleted', ['user' => $uid, 'work' => (int)$w['id']]);
        json_response(200, ['work' => my_work($uid)]);
    }
    if ($action === 'order') {
        $stmt = db()->prepare('UPDATE work_items SET sort = ? WHERE id = ? AND user_id = ?');
        foreach (array_slice(is_array($in['ids'] ?? null) ? $in['ids'] : [], 0, 100) as $i => $id) {
            $stmt->execute([$i, (int)$id, $uid]);
        }
        json_response(200, ['work' => my_work($uid)]);
    }
    if ($action === 'update') {
        $w = find_mine($uid, $in['id'] ?? 0);
        $_POST = $in; // reuse the same field rules as uploads
        [$fields, $errors] = work_fields($uid);
        if ($errors) {
            json_response(422, ['error' => 'Check the highlighted fields.', 'errors' => $errors]);
        }
        $changed = $fields['title'] !== $w['title'] || $fields['description'] !== $w['description'] || $fields['client'] !== $w['client_credit'];
        $status = $changed && $w['status'] === 'approved' ? 'pending' : $w['status'];
        db()->prepare('UPDATE work_items SET title = ?, description = ?, discipline = ?, client_credit = ?, status = ?, updated_at = ? WHERE id = ?')
            ->execute([$fields['title'], $fields['description'], $fields['discipline'], $fields['client'], $status === 'rejected' ? 'pending' : $status, now_utc(), $w['id']]);
        json_response(200, ['work' => my_work($uid)]);
    }
    json_response(400, ['error' => 'Unknown request.']);
}

/** @return array{0:array,1:array} */
function work_fields(int $uid): array
{
    $errors = [];
    $title = form_text('title', 120);
    $description = form_text('description', 1200);
    $client = form_text('client', 120);
    $discipline = form_text('discipline', 80);
    if ($title === '') {
        $errors['title'] = 'Give this piece a title.';
    }
    if (!in_array($discipline, MARKET_SERVICES, true)) {
        $errors['discipline'] = 'Choose the discipline this work shows.';
    }
    // Work captions are public too: the same contact check as messages and profiles.
    require_once __DIR__ . '/../inc/detection.php';
    $scan = scan_text($title . "\n" . $description . "\n" . $client);
    if ($scan['contact']) {
        $errors['description'] = 'Remove phone numbers, emails and chat links. Clients reach you through Pamsika.';
    }
    if ($scan['score'] > 0) {
        record_signal($uid, 'work', null, $scan, $title . ' — ' . $description);
    }
    return [compact('title', 'description', 'client', 'discipline'), $errors];
}

// ---- New sample (multipart) ----
if (!rate_limit('work_upload_' . $uid, 30, 86400, false)) {
    json_response(429, ['error' => 'You have added a lot of work today. Try again tomorrow.']);
}
$count = db()->prepare("SELECT COUNT(*) FROM work_items WHERE user_id = ? AND status IN ('pending', 'approved')");
$count->execute([$uid]);
if ((int)$count->fetchColumn() >= WORK_LIMIT_PER_CREATOR) {
    json_response(409, ['error' => 'You can show up to ' . WORK_LIMIT_PER_CREATOR . ' pieces. Remove one to add another.']);
}
$kind = form_text('kind', 10);
if (!in_array($kind, WORK_KINDS, true)) {
    json_response(400, ['error' => 'Choose an image, an audio file or a video link.']);
}
[$fields, $errors] = work_fields($uid);
if (($_POST['rights'] ?? '') !== '1') {
    $errors['rights'] = 'Confirm that you made this work and may show it.';
}
$video = null;
if ($kind === 'video') {
    $video = parse_video_link(form_text('url', 300));
    if (!$video) {
        $errors['url'] = 'Paste a YouTube or Vimeo link. Video files are not uploaded here.';
    }
}
if ($errors) {
    json_response(422, ['error' => 'Check the highlighted fields.', 'errors' => $errors]);
}

$fileKey = $thumbKey = $mime = null;
$bytes = 0;
$w = $h = null;
if ($kind === 'image') {
    $f = uploaded_file('file', UPLOAD_IMAGE_MAX);
    $img = process_image($f['tmp_name']);
    if (!$img['ok']) {
        json_response(422, ['error' => $img['error'], 'errors' => ['file' => $img['error']]]);
    }
    $fileKey = new_storage_key('work', 'webp');
    $thumbKey = str_replace('.webp', '-720.webp', $fileKey);
    if (!storage_put($fileKey, $img['full'], 'image/webp') || !storage_put($thumbKey, $img['thumb'], 'image/webp')) {
        json_response(503, ['error' => 'We could not save the file. Try again in a few minutes.']);
    }
    [$mime, $bytes, $w, $h] = ['image/webp', strlen($img['full']), $img['width'], $img['height']];
} elseif ($kind === 'audio') {
    $f = uploaded_file('file', UPLOAD_AUDIO_MAX);
    $a = check_audio($f['tmp_name']);
    if (!$a['ok']) {
        json_response(422, ['error' => $a['error'], 'errors' => ['file' => $a['error']]]);
    }
    $fileKey = new_storage_key('work', $a['ext']);
    if (!storage_put($fileKey, (string)file_get_contents($f['tmp_name']), $a['mime'])) {
        json_response(503, ['error' => 'We could not save the file. Try again in a few minutes.']);
    }
    // An optional cover image for the audio.
    if (($_FILES['cover']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK) {
        $cover = process_image(uploaded_file('cover', UPLOAD_IMAGE_MAX)['tmp_name'], 1200, 720);
        if ($cover['ok']) {
            $thumbKey = new_storage_key('work', 'webp');
            storage_put($thumbKey, $cover['thumb'], 'image/webp');
            [$w, $h] = [$cover['width'], $cover['height']];
        }
    }
    [$mime, $bytes] = [$a['mime'], (int)$f['size']];
}

$now = now_utc();
db()->prepare('INSERT INTO work_items (user_id, title, description, discipline, kind, file_key, thumb_key, mime, bytes, width, height, video_url, client_credit, rights_confirmed, status, sort, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 0, ?, ?)')
    ->execute([$uid, $fields['title'], $fields['description'], $fields['discipline'], $kind, $fileKey, $thumbKey, $mime, $bytes, $w, $h, $video['watch'] ?? null, $fields['client'], 'pending', $now, $now]);
audit('work_uploaded', ['user' => $uid, 'kind' => $kind]);
notify_admins_new_work();
json_response(201, ['work' => my_work($uid)]);
