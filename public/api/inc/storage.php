<?php
/**
 * Where uploaded work samples live, and how they get there.
 *
 * Two drivers, chosen in the private config under `storage.driver`:
 *  - local: files under public_html/uploads (or storage.local_dir), served by Apache.
 *  - r2:    a Cloudflare R2 bucket, written with a signed S3 PUT and served from its public domain.
 *
 * Every file is checked by its bytes (not its name), images are re-encoded to WebP,
 * which also drops camera EXIF data such as GPS location, and keys are random,
 * so nothing can be guessed or overwritten.
 */
declare(strict_types=1);

const UPLOAD_IMAGE_TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
const UPLOAD_AUDIO_TYPES = ['audio/mpeg' => 'mp3', 'audio/mp4' => 'm4a', 'audio/x-m4a' => 'm4a', 'audio/aac' => 'aac', 'audio/wav' => 'wav', 'audio/x-wav' => 'wav', 'audio/ogg' => 'ogg'];
const UPLOAD_IMAGE_MAX = 15 * 1024 * 1024;
const UPLOAD_AUDIO_MAX = 20 * 1024 * 1024;
// GD holds 4 bytes a pixel and a rotation makes a second copy: 24 MP stays inside PHP's 256 MB.
const UPLOAD_IMAGE_MAX_PIXELS = 24_000_000;

function storage_config(): array
{
    return pamsika_config()['storage'] ?? ['driver' => 'local'];
}

/** Public URL for a stored key, or '' when there is none. */
function storage_url(?string $key): string
{
    if (!$key) {
        return '';
    }
    $cfg = storage_config();
    if (($cfg['driver'] ?? 'local') === 'r2') {
        return rtrim((string)($cfg['r2_public_url'] ?? ''), '/') . '/' . $key;
    }
    return rtrim((string)($cfg['local_url'] ?? '/uploads'), '/') . '/' . $key;
}

function local_upload_dir(): string
{
    $dir = (string)(storage_config()['local_dir'] ?? '');
    if ($dir === '') {
        $dir = dirname(__DIR__, 2) . '/uploads';
    }
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    // Never run anything from the uploads folder, whatever it is called.
    $guard = $dir . '/.htaccess';
    if (!is_file($guard)) {
        file_put_contents($guard, "Options -Indexes -ExecCGI\nRemoveHandler .php .phtml .php5 .php7 .phar\nRemoveType .php .phtml .php5 .php7 .phar\n<FilesMatch \"\\.(php|phtml|phar|php\\d)$\">\n  Require all denied\n</FilesMatch>\nHeader set X-Content-Type-Options nosniff\nHeader set Content-Security-Policy \"default-src 'none'; style-src 'unsafe-inline'; sandbox\"\n");
    }
    return $dir;
}

/** Store bytes under $key. Returns true on success. */
function storage_put(string $key, string $bytes, string $mime): bool
{
    $cfg = storage_config();
    if (($cfg['driver'] ?? 'local') === 'r2') {
        return r2_request('PUT', $key, $bytes, $mime);
    }
    $path = local_upload_dir() . '/' . $key;
    if (!is_dir(dirname($path))) {
        mkdir(dirname($path), 0755, true);
    }
    return file_put_contents($path, $bytes, LOCK_EX) !== false;
}

function storage_delete(?string $key): void
{
    if (!$key || !preg_match('#^[a-z0-9/_.-]+$#', $key) || str_contains($key, '..')) {
        return;
    }
    $cfg = storage_config();
    if (($cfg['driver'] ?? 'local') === 'r2') {
        r2_request('DELETE', $key, '', '');
        return;
    }
    $path = local_upload_dir() . '/' . $key;
    if (is_file($path)) {
        unlink($path);
    }
}

/** A signed (AWS Signature V4) request to R2's S3-compatible API. */
function r2_request(string $method, string $key, string $body, string $mime): bool
{
    $cfg = storage_config();
    foreach (['r2_account_id', 'r2_bucket', 'r2_access_key', 'r2_secret_key'] as $k) {
        if (empty($cfg[$k])) {
            error_log("Pamsika: storage.{$k} is not set");
            return false;
        }
    }
    $host = $cfg['r2_account_id'] . '.r2.cloudflarestorage.com';
    $path = '/' . $cfg['r2_bucket'] . '/' . implode('/', array_map('rawurlencode', explode('/', $key)));
    $amzDate = gmdate('Ymd\THis\Z');
    $date = substr($amzDate, 0, 8);
    $hash = hash('sha256', $body);
    $headers = ['host' => $host, 'x-amz-content-sha256' => $hash, 'x-amz-date' => $amzDate];
    if ($method === 'PUT') {
        $headers['content-type'] = $mime;
        $headers['cache-control'] = 'public, max-age=31536000, immutable';
    }
    ksort($headers);
    $canonHeaders = '';
    foreach ($headers as $k => $v) {
        $canonHeaders .= $k . ':' . trim($v) . "\n";
    }
    $signed = implode(';', array_keys($headers));
    $canonical = "{$method}\n{$path}\n\n{$canonHeaders}\n{$signed}\n{$hash}";
    $scope = "{$date}/auto/s3/aws4_request";
    $toSign = "AWS4-HMAC-SHA256\n{$amzDate}\n{$scope}\n" . hash('sha256', $canonical);
    $k = hash_hmac('sha256', $date, 'AWS4' . $cfg['r2_secret_key'], true);
    foreach (['auto', 's3', 'aws4_request'] as $part) {
        $k = hash_hmac('sha256', $part, $k, true);
    }
    $sig = hash_hmac('sha256', $toSign, $k);
    $out = ['Authorization: AWS4-HMAC-SHA256 Credential=' . $cfg['r2_access_key'] . "/{$scope}, SignedHeaders={$signed}, Signature={$sig}"];
    foreach ($headers as $k2 => $v) {
        if ($k2 !== 'host') {
            $out[] = "{$k2}: {$v}";
        }
    }
    $ch = curl_init("https://{$host}{$path}");
    curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => $out, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60]);
    curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if ($status < 200 || $status >= 300) {
        error_log("Pamsika: R2 {$method} {$key} failed with HTTP {$status}");
        return false;
    }
    return true;
}

/** A random, unguessable key such as work/2026/12/3f9c…e1.webp */
function new_storage_key(string $folder, string $ext): string
{
    return $folder . '/' . gmdate('Y/m') . '/' . bin2hex(random_bytes(16)) . '.' . $ext;
}

/**
 * Check an uploaded image and re-encode it to WebP at two sizes.
 * @return array{ok:bool, error?:string, full?:string, thumb?:string, width?:int, height?:int}
 */
function process_image(string $tmpPath, int $fullEdge = 2000, int $thumbEdge = 720, int $minW = 400, int $minH = 300): array
{
    $size = @getimagesize($tmpPath);
    if (!$size || !isset(UPLOAD_IMAGE_TYPES[$size['mime'] ?? ''])) {
        return ['ok' => false, 'error' => 'Upload a JPG, PNG or WebP image.'];
    }
    [$w, $h] = $size;
    if ($w < $minW || $h < $minH) {
        return ['ok' => false, 'error' => $minW < 400 ? "This image is too small. Upload one at least {$minW} pixels across." : 'This image is too small to show well. Upload one at least 1200 pixels wide.'];
    }
    if ($w * $h > UPLOAD_IMAGE_MAX_PIXELS) {
        return ['ok' => false, 'error' => 'This image has too many pixels. Export it at 6000 by 4000 pixels or smaller.'];
    }
    $src = match ($size['mime']) {
        'image/jpeg' => @imagecreatefromjpeg($tmpPath),
        'image/png' => @imagecreatefrompng($tmpPath),
        'image/webp' => @imagecreatefromwebp($tmpPath),
    };
    if (!$src) {
        return ['ok' => false, 'error' => 'We could not read this image. Export it again and retry.'];
    }
    // Phones store rotation in EXIF; apply it before EXIF is dropped.
    if ($size['mime'] === 'image/jpeg' && function_exists('exif_read_data')) {
        $o = (int)(@exif_read_data($tmpPath)['Orientation'] ?? 1);
        $rot = [3 => 180, 6 => -90, 8 => 90][$o] ?? 0;
        if ($rot) {
            $src = imagerotate($src, $rot, 0);
            [$w, $h] = [imagesx($src), imagesy($src)];
        }
    }
    $encode = static function (\GdImage $img, int $edge) use ($w, $h): string {
        $scale = min(1, $edge / max($w, $h));
        $nw = max(1, (int)round($w * $scale));
        $nh = max(1, (int)round($h * $scale));
        $dst = imagecreatetruecolor($nw, $nh);
        imagealphablending($dst, false);
        imagesavealpha($dst, true);
        imagecopyresampled($dst, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
        ob_start();
        imagewebp($dst, null, 82);
        imagedestroy($dst);
        return (string)ob_get_clean();
    };
    $full = $encode($src, $fullEdge);
    $thumb = $encode($src, $thumbEdge);
    imagedestroy($src);
    $scale = min(1, $fullEdge / max($w, $h));
    return ['ok' => true, 'full' => $full, 'thumb' => $thumb, 'width' => (int)round($w * $scale), 'height' => (int)round($h * $scale)];
}

/** Audio is kept as uploaded, after its bytes prove it is audio. */
function check_audio(string $tmpPath): array
{
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($tmpPath) ?: '';
    if ($mime === 'video/mp4' || $mime === 'application/octet-stream') {
        // .m4a files are MP4 containers; accept them only with an audio brand.
        $head = (string)file_get_contents($tmpPath, false, null, 0, 16);
        if (str_contains($head, 'ftypM4A')) {
            $mime = 'audio/mp4';
        }
    }
    if (!isset(UPLOAD_AUDIO_TYPES[$mime])) {
        return ['ok' => false, 'error' => 'Upload an MP3, M4A, WAV or OGG audio file.'];
    }
    return ['ok' => true, 'mime' => $mime === 'audio/x-m4a' ? 'audio/mp4' : ($mime === 'audio/x-wav' ? 'audio/wav' : $mime), 'ext' => UPLOAD_AUDIO_TYPES[$mime]];
}

/**
 * Only YouTube and Vimeo links, turned into their privacy-friendly embed address.
 * @return array{watch:string, embed:string}|null
 */
function parse_video_link(string $url): ?array
{
    $url = trim($url);
    if (preg_match('#^https://(?:www\.|m\.)?(?:youtube\.com/(?:watch\?(?:.*&)?v=|shorts/|embed/)|youtu\.be/)([A-Za-z0-9_-]{11})#', $url, $m)) {
        return ['watch' => 'https://www.youtube.com/watch?v=' . $m[1], 'embed' => 'https://www.youtube-nocookie.com/embed/' . $m[1]];
    }
    if (preg_match('#^https://(?:www\.)?vimeo\.com/(?:video/)?(\d{6,12})(?:/([a-f0-9]{6,20}))?#', $url, $m)) {
        $hash = isset($m[2]) ? '?h=' . $m[2] : '';
        return ['watch' => 'https://vimeo.com/' . $m[1] . (isset($m[2]) ? '/' . $m[2] : ''), 'embed' => 'https://player.vimeo.com/video/' . $m[1] . $hash . ($hash ? '&' : '?') . 'dnt=1'];
    }
    return null;
}
