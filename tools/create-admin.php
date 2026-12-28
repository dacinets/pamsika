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
// In the repo the API sits in ../public; on Bluehost, in ~/public_html, or in a subfolder of it
// such as ~/public_html/pamsika when pamsika.com is the account's main domain (DEPLOYMENT.md 4b).
// PAMSIKA_SITE_DIR names the site folder if it is somewhere else.
$home = getenv('HOME') ?: dirname(__DIR__);
$inc = null;
foreach ([getenv('PAMSIKA_SITE_DIR') ?: null, __DIR__ . '/../public', $home . '/public_html', $home . '/public_html/pamsika'] as $dir) {
    if ($dir && is_file($dir . '/api/inc/bootstrap.php')) { $inc = $dir . '/api/inc'; break; }
}
if ($inc === null) { fwrite(STDERR, "Can't find the site's api/inc folder. Run again with PAMSIKA_SITE_DIR=~/public_html/<folder>\n"); exit(1); }
require $inc . '/bootstrap.php';
require $inc . '/auth.php';
// bootstrap.php hides errors for the web; on the command line, say what went wrong.
ini_set('display_errors', 'stderr');
set_exception_handler(static function (Throwable $e): void {
    fwrite(STDERR, 'Failed: ' . $e->getMessage() . "\n");
    exit(1);
});
echo "Using the site in " . dirname($inc, 2) . "\n";
// Connect here first so a database problem prints its real reason (db() only logs it).
$c = pamsika_config()['db'] ?? [];
if (($c['driver'] ?? 'mysql') !== 'sqlite') {
    try {
        new PDO(sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $c['host'] ?? 'localhost', (int)($c['port'] ?? 3306), $c['database'] ?? ''), $c['username'] ?? '', $c['password'] ?? '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5]);
    } catch (PDOException $e) {
        fwrite(STDERR, "Can't connect to the database '" . ($c['database'] ?? '') . "' as user '" . ($c['username'] ?? '') . "': " . $e->getMessage() . "\n");
        fwrite(STDERR, "Check db.database, db.username and db.password in the private config (cPanel adds your account prefix to both names), and that the user is added to the database with ALL PRIVILEGES.\n");
        exit(1);
    }
}
$user = find_user_by_email($email);
if ($user) {
    db()->prepare('UPDATE users SET is_admin = 1, updated_at = ? WHERE id = ?')->execute([now_utc(), $user['id']]);
    echo "{$email} already had an account. It is now an admin: sign in with its existing password (or use Forgot password).\n";
    exit(0);
}
$password = implode('-', str_split(bin2hex(random_bytes(9)), 6));
$now = now_utc();
db()->prepare('INSERT INTO users (email, password_hash, display_name, is_admin, status, email_verified_at, terms_version, terms_accepted_at, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)')
    ->execute([$email, password_hash($password, PASSWORD_DEFAULT), $name ?: 'Pamsika admin', 'active', $now, TERMS_VERSION, $now, $now, $now]);
echo "Admin created: {$email}\nOne-time password: {$password}\nSign in at /account/sign-in/, set up two-step sign-in, add a passkey, then change this password.\n";
