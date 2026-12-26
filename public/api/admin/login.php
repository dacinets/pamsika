<?php
/** Retired: admins now sign in with their Pamsika account at /account/sign-in/ (two-step, passkey for the dashboard). */
declare(strict_types=1);
require __DIR__ . '/../inc/bootstrap.php';
json_response(410, ['error' => 'Sign in at /account/sign-in/ with your Pamsika admin account.', 'signIn' => '/account/sign-in/?next=/admin/']);
