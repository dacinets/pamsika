<?php
/**
 * POST /api/account/signup.php — creates a creator and/or organisation account.
 * The new session is half signed in: the next step is setting up a second factor.
 */
declare(strict_types=1);
require __DIR__ . '/_common.php';
require_method('POST');
require_same_origin();

if (!rate_limit('signup', 30, 3600)) {
    json_response(429, ['error' => 'Too many sign-ups from this connection. Try again in an hour.']);
}
$in = read_json_body(4000);
if (!empty($in['website'])) { // honeypot
    json_response(400, ['error' => 'Check your details and try again.']);
}
require_turnstile($in, 'signup');
$errors = [];
$name = trim(is_string($in['name'] ?? null) ? $in['name'] : '');
$email = strtolower(trim(is_string($in['email'] ?? null) ? $in['email'] : ''));
$password = is_string($in['password'] ?? null) ? $in['password'] : '';
$roles = is_array($in['roles'] ?? null) ? array_values(array_intersect(['creator', 'organisation'], $in['roles'])) : [];

if ($name === '' || mb_strlen($name, 'UTF-8') > 120) $errors['name'] = 'Enter your name, up to 120 characters.';
elseif (preg_match('#(https?:|www\.|@|/|\.(com|net|org|mw|io|co)\b|\d{5,})#i', $name)) $errors['name'] = 'Use your name only, without links, emails or numbers.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) $errors['email'] = 'Enter a valid email address.';
if (!$roles) $errors['roles'] = 'Choose at least one: creator or organisation.';
if (($in['terms'] ?? false) !== true) $errors['terms'] = 'Accept the terms and privacy policy to create an account.';
if (!isset($errors['email']) && ($problem = password_problem($password, $email))) $errors['password'] = $problem;
if ($errors) {
    json_response(422, ['error' => 'Check the highlighted fields.', 'errors' => $errors]);
}

if (find_user_by_email($email)) {
    // Don't reveal which emails have accounts: tell the owner by email instead.
    send_mail($email, 'Someone tried to create a Pamsika account with your email', "Someone tried to sign up to Pamsika with this email address, which already has an account.\r\n\r\nIf it was you, sign in here: " . site_url('/account/sign-in/') . "\r\nForgot your password? " . site_url('/account/reset/'));
    audit('account_signup_duplicate');
    json_response(202, ['created' => false, 'checkEmail' => true]);
}

$now = now_utc();
db()->prepare('INSERT INTO users (email, password_hash, display_name, is_creator, is_org, status, terms_version, terms_accepted_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    ->execute([$email, password_hash($password, PASSWORD_DEFAULT), $name, in_array('creator', $roles, true) ? 1 : 0, in_array('organisation', $roles, true) ? 1 : 0, 'active', TERMS_VERSION, $now, $now, $now]);
$user = find_user_by_email($email);
send_verification_email($user);
begin_password_stage($user);
audit('account_signup', ['user' => (int)$user['id'], 'roles' => $roles]);
json_response(201, ['created' => true] + session_payload($user));
