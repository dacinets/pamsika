<?php
/** Shared start for /api/creator endpoints. */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
require_once __DIR__ . '/../inc/auth.php';
require_once __DIR__ . '/../inc/creators.php';

/** The uploaded file under $field, or a JSON error that says what went wrong. */
function uploaded_file(string $field, int $maxBytes): array
{
    $f = $_FILES[$field] ?? null;
    if (!$f || !is_array($f) || is_array($f['error'])) {
        json_response(400, ['error' => 'Choose a file to upload.']);
    }
    $tooBig = 'This file is too large. The limit is ' . round($maxBytes / 1048576) . ' MB.';
    if (in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || $f['size'] > $maxBytes) {
        json_response(413, ['error' => $tooBig]);
    }
    if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
        json_response(400, ['error' => 'The upload did not finish. Try again.']);
    }
    return $f;
}

/** The form fields of a multipart request, trimmed and bounded. */
function form_text(string $key, int $max): string
{
    $v = is_string($_POST[$key] ?? null) ? trim($_POST[$key]) : '';
    return mb_substr($v, 0, $max, 'UTF-8');
}
