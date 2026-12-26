<?php
/**
 * Creates an admin account, or makes an existing account an admin.
 *   php tools/create-admin.php you@pamsika.com "Your Name"
 * Prints a one-time password to sign in with; you must then set up an
 * authenticator app and a passkey before the dashboard opens.
 * Uses the private config (PAMSIKA_CONFIG, or ../private/pamsika-config.php).
 */
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { exit(1); }
[$script, $email, $name] = array_pad($argv, 3, '');
$email = strtolower(trim($email));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) { fwrite(STDERR, "Usage: php tools/create-admin.php email \"Name\"\n"); exit(1); }
// In the repo the API sits in ../public; on Bluehost, in ~/public_html next to this file's folder.
$inc = is_dir(__DIR__ . '/../public/api/inc') ? __DIR__ . '/../public/api/inc' : (getenv('HOME') ?: dirname(__DIR__)) . '/public_html/api/inc';
require $inc . '/bootstrap.php';
require $inc . '/auth.php';
$user = find_user_by_email($email);
if ($user) {
    db()->prepare('UPDATE users SET is_admin = 1, updated_at = ? WHERE id = ?')->execute([now_utc(), $user['id']]);
    echo "{$email} is now an admin. Sign in with its existing password.\n";
    exit(0);
}
$password = implode('-', str_split(bin2hex(random_bytes(9)), 6));
$now = now_utc();
db()->prepare('INSERT INTO users (email, password_hash, display_name, is_admin, status, email_verified_at, terms_version, terms_accepted_at, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)')
    ->execute([$email, password_hash($password, PASSWORD_DEFAULT), $name ?: 'Pamsika admin', 'active', $now, TERMS_VERSION, $now, $now, $now]);
echo "Admin created: {$email}\nOne-time password: {$password}\nSign in at /account/sign-in/, set up two-step sign-in, add a passkey, then change this password.\n";
