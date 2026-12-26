-- ============================================================================
-- Pamsika website — MySQL 8 / MariaDB 10.4+ schema (Bluehost cPanel)
-- Import once in phpMyAdmin: select the database, Import, choose this file.
-- Safe to re-run: every statement is IF NOT EXISTS.
-- All timestamps are stored in UTC as 'YYYY-MM-DD HH:MM:SS'.
-- ============================================================================

SET NAMES utf8mb4;

-- Enquiries from every website form (campaign, adapt, contact, market, creator).
CREATE TABLE IF NOT EXISTS `enquiries` (
  `id` CHAR(36) NOT NULL COMMENT 'Client-generated request UUID; makes retries idempotent',
  `reference` VARCHAR(16) NOT NULL,
  `kind` VARCHAR(20) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `business` VARCHAR(180) NOT NULL DEFAULT '',
  `message` TEXT NOT NULL,
  `details` TEXT NOT NULL COMMENT 'JSON: idea, market, budget, timing, services, portfolio',
  `payload_hash` CHAR(64) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'new',
  `notes` TEXT NULL,
  `ip_hash` CHAR(64) NULL COMMENT 'Salted HMAC; raw IPs are never stored',
  `consent_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_enquiries_created` (`created_at`),
  KEY `idx_enquiries_status` (`status`),
  KEY `idx_enquiries_kind` (`kind`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cookie-free analytics: one row per page view or tracked interaction.
CREATE TABLE IF NOT EXISTS `analytics_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME NOT NULL,
  `day` DATE NOT NULL,
  `type` VARCHAR(20) NOT NULL,
  `path` VARCHAR(220) NOT NULL,
  `label` VARCHAR(120) NOT NULL DEFAULT '',
  `referrer` VARCHAR(120) NOT NULL DEFAULT '',
  `utm_source` VARCHAR(60) NOT NULL DEFAULT '',
  `device` VARCHAR(10) NOT NULL,
  `browser` VARCHAR(12) NOT NULL,
  `lang` VARCHAR(10) NOT NULL DEFAULT '',
  `visitor` CHAR(16) NOT NULL COMMENT 'Daily-rotating hash; cannot be linked across days',
  PRIMARY KEY (`id`),
  KEY `idx_events_day_type` (`day`, `type`),
  KEY `idx_events_visitor` (`day`, `visitor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `rate_limits` (
  `bucket` CHAR(40) NOT NULL,
  `hits` INT UNSIGNED NOT NULL DEFAULT 0,
  `expires_at` DATETIME NOT NULL,
  PRIMARY KEY (`bucket`),
  KEY `idx_rate_limits_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_log` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME NOT NULL,
  `event` VARCHAR(64) NOT NULL,
  `ip_hash` CHAR(64) NULL,
  `detail` TEXT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_audit_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Accounts (stage 2): creators, organisations and admins share one table.
-- Every account must set up a second factor before it can do anything.
-- ============================================================================
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(254) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `display_name` VARCHAR(120) NOT NULL,
  `is_creator` TINYINT(1) NOT NULL DEFAULT 0,
  `is_org` TINYINT(1) NOT NULL DEFAULT 0,
  `is_admin` TINYINT(1) NOT NULL DEFAULT 0,
  `status` VARCHAR(16) NOT NULL DEFAULT 'active' COMMENT 'active, suspended or banned',
  `email_verified_at` DATETIME NULL,
  `totp_secret` VARCHAR(255) NULL COMMENT 'Encrypted with app.secret_key (libsodium secretbox)',
  `totp_enabled_at` DATETIME NULL,
  `totp_last_step` BIGINT NOT NULL DEFAULT 0 COMMENT 'Last accepted 30 s step; blocks code replay',
  `session_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Bumped to sign out every device',
  `terms_version` VARCHAR(16) NOT NULL,
  `terms_accepted_at` DATETIME NOT NULL,
  `last_login_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_email` (`email`),
  KEY `idx_users_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_recovery_codes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `code_hash` CHAR(64) NOT NULL,
  `used_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_recovery_user` (`user_id`),
  CONSTRAINT `fk_recovery_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_passkeys` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `credential_id` VARCHAR(512) NOT NULL COMMENT 'base64url',
  `public_key` TEXT NOT NULL COMMENT 'PEM',
  `sign_count` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `label` VARCHAR(80) NOT NULL DEFAULT '',
  `created_at` DATETIME NOT NULL,
  `last_used_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_passkey_credential` (`credential_id`(255)),
  KEY `idx_passkeys_user` (`user_id`),
  CONSTRAINT `fk_passkey_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One-time links: email confirmation and password reset. Only hashes are stored.
CREATE TABLE IF NOT EXISTS `auth_tokens` (
  `token_hash` CHAR(64) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `purpose` VARCHAR(20) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`token_hash`),
  KEY `idx_tokens_user` (`user_id`),
  CONSTRAINT `fk_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Devices that have completed two-factor sign-in; a new one triggers an email.
CREATE TABLE IF NOT EXISTS `user_devices` (
  `user_id` BIGINT UNSIGNED NOT NULL,
  `device_hash` CHAR(64) NOT NULL,
  `label` VARCHAR(80) NOT NULL DEFAULT '',
  `first_seen` DATETIME NOT NULL,
  `last_seen` DATETIME NOT NULL,
  PRIMARY KEY (`user_id`, `device_hash`),
  CONSTRAINT `fk_devices_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Creative Market: creator profiles and work samples (stage 3)
-- A profile is public once it has a handle, a confirmed email and at least one approved sample.
-- Every sample waits for a person to approve it before it appears anywhere public.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `creator_profiles` (
  `user_id` BIGINT UNSIGNED NOT NULL,
  `handle` VARCHAR(30) NOT NULL,
  `headline` VARCHAR(120) NOT NULL DEFAULT '',
  `bio` TEXT NULL,
  `location` VARCHAR(80) NOT NULL DEFAULT '',
  `disciplines` JSON NULL,
  `links` JSON NULL,
  `avatar_key` VARCHAR(160) NULL,
  `available` TINYINT(1) NOT NULL DEFAULT 1,
  `visibility` VARCHAR(12) NOT NULL DEFAULT 'visible',
  `moderation_note` VARCHAR(500) NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uniq_creator_handle` (`handle`),
  CONSTRAINT `fk_profile_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `work_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `description` VARCHAR(1200) NOT NULL DEFAULT '',
  `discipline` VARCHAR(80) NOT NULL,
  `kind` VARCHAR(12) NOT NULL,
  `file_key` VARCHAR(160) NULL,
  `thumb_key` VARCHAR(160) NULL,
  `mime` VARCHAR(60) NULL,
  `bytes` INT UNSIGNED NOT NULL DEFAULT 0,
  `width` INT UNSIGNED NULL,
  `height` INT UNSIGNED NULL,
  `video_url` VARCHAR(300) NULL,
  `client_credit` VARCHAR(120) NOT NULL DEFAULT '',
  `rights_confirmed` TINYINT(1) NOT NULL DEFAULT 0,
  `status` VARCHAR(12) NOT NULL DEFAULT 'pending',
  `moderation_note` VARCHAR(500) NULL,
  `reviewed_by` BIGINT UNSIGNED NULL,
  `reviewed_at` DATETIME NULL,
  `sort` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_work_user` (`user_id`, `status`),
  KEY `idx_work_status` (`status`, `created_at`),
  CONSTRAINT `fk_work_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Creative Market: jobs, proposals, messages, contracts (stage 4)
-- ---------------------------------------------------------------------------
-- What an organisation tells creators about itself. Shown on its jobs.
CREATE TABLE IF NOT EXISTS `org_profiles` (
  `user_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `sector` VARCHAR(60) NOT NULL DEFAULT '',
  `location` VARCHAR(80) NOT NULL DEFAULT '',
  `website` VARCHAR(300) NOT NULL DEFAULT '',
  `about` TEXT NULL,
  `logo_key` VARCHAR(160) NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_org_profile_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `jobs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` BIGINT UNSIGNED NOT NULL,
  `org_name` VARCHAR(120) NOT NULL DEFAULT '',
  `title` VARCHAR(140) NOT NULL,
  `description` TEXT NOT NULL,
  `discipline` VARCHAR(80) NOT NULL,
  `budget_type` VARCHAR(10) NOT NULL DEFAULT 'fixed',
  `budget_min` INT UNSIGNED NULL,
  `budget_max` INT UNSIGNED NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'MWK',
  `location` VARCHAR(80) NOT NULL DEFAULT '',
  `remote` TINYINT(1) NOT NULL DEFAULT 1,
  `deadline` DATE NULL,
  `status` VARCHAR(12) NOT NULL DEFAULT 'open',
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_jobs_status` (`status`, `created_at`),
  KEY `idx_jobs_client` (`client_id`),
  CONSTRAINT `fk_jobs_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `proposals` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_id` BIGINT UNSIGNED NOT NULL,
  `creator_id` BIGINT UNSIGNED NOT NULL,
  `cover_letter` TEXT NOT NULL,
  `amount` INT UNSIGNED NOT NULL,
  `days` INT UNSIGNED NOT NULL,
  `status` VARCHAR(12) NOT NULL DEFAULT 'submitted',
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_proposal` (`job_id`, `creator_id`),
  CONSTRAINT `fk_proposal_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_proposal_creator` FOREIGN KEY (`creator_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `threads` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_id` BIGINT UNSIGNED NOT NULL,
  `client_id` BIGINT UNSIGNED NOT NULL,
  `creator_id` BIGINT UNSIGNED NOT NULL,
  `last_message_at` DATETIME NOT NULL,
  `client_read_at` DATETIME NULL,
  `creator_read_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_thread` (`job_id`, `creator_id`),
  KEY `idx_thread_client` (`client_id`, `last_message_at`),
  KEY `idx_thread_creator` (`creator_id`, `last_message_at`),
  CONSTRAINT `fk_thread_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- `body` is what the other person sees (contact details masked); `original` is kept only when masking changed it, for moderators.
CREATE TABLE IF NOT EXISTS `messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `thread_id` BIGINT UNSIGNED NOT NULL,
  `sender_id` BIGINT UNSIGNED NOT NULL,
  `kind` VARCHAR(12) NOT NULL DEFAULT 'text',
  `body` TEXT NOT NULL,
  `original` TEXT NULL,
  `risk` SMALLINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_messages_thread` (`thread_id`, `id`),
  CONSTRAINT `fk_message_thread` FOREIGN KEY (`thread_id`) REFERENCES `threads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One contract per hire. While Pamsika payments are switched off, the creator adds how they want to be paid
-- (payout_note, seen only by the client) and the client marks it paid directly (payment_status = 'paid_direct').
CREATE TABLE IF NOT EXISTS `contracts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_id` BIGINT UNSIGNED NOT NULL,
  `proposal_id` BIGINT UNSIGNED NULL,
  `thread_id` BIGINT UNSIGNED NOT NULL,
  `client_id` BIGINT UNSIGNED NOT NULL,
  `creator_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(140) NOT NULL,
  `scope` TEXT NOT NULL,
  `amount` INT UNSIGNED NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'MWK',
  `due_date` DATE NULL,
  `status` VARCHAR(12) NOT NULL DEFAULT 'offered',
  `payment_status` VARCHAR(16) NOT NULL DEFAULT 'not_collected',
  `payout_note` VARCHAR(300) NULL,
  `fee_percent` DECIMAL(5,2) NOT NULL DEFAULT 0,
  `offered_at` DATETIME NOT NULL,
  `accepted_at` DATETIME NULL,
  `delivered_at` DATETIME NULL,
  `completed_at` DATETIME NULL,
  `ended_at` DATETIME NULL,
  `client_rating` TINYINT NULL,
  `client_review` VARCHAR(600) NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_contract_client` (`client_id`, `status`),
  KEY `idx_contract_creator` (`creator_id`, `status`),
  CONSTRAINT `fk_contract_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Off-platform deal detection. Signals are scored automatically; a person decides every outcome.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `trust_cases` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `status` VARCHAR(10) NOT NULL DEFAULT 'open',
  `score` INT NOT NULL DEFAULT 0,
  `outcome` VARCHAR(12) NULL,
  `decision_note` VARCHAR(1000) NULL,
  `decided_by` BIGINT UNSIGNED NULL,
  `decided_at` DATETIME NULL,
  `opened_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_cases_status` (`status`, `score`),
  KEY `idx_cases_user` (`user_id`),
  CONSTRAINT `fk_case_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `trust_signals` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `case_id` BIGINT UNSIGNED NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `source` VARCHAR(16) NOT NULL,
  `source_id` BIGINT UNSIGNED NULL,
  `score` INT NOT NULL,
  `reasons` JSON NULL,
  `excerpt` VARCHAR(600) NOT NULL DEFAULT '',
  `ai_verdict` VARCHAR(400) NULL,
  `reported_by` BIGINT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_signals_user` (`user_id`, `created_at`),
  KEY `idx_signals_case` (`case_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Payments (stage 5): built, switched off until an admin turns them on.
CREATE TABLE IF NOT EXISTS `settings` (
  `name` VARCHAR(64) NOT NULL,
  `value` VARCHAR(255) NOT NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `contract_id` BIGINT UNSIGNED NOT NULL,
  `provider` VARCHAR(20) NOT NULL,
  `tx_ref` VARCHAR(64) NOT NULL,
  `amount` INT UNSIGNED NOT NULL,
  `fee` INT UNSIGNED NOT NULL DEFAULT 0,
  `currency` CHAR(3) NOT NULL DEFAULT 'MWK',
  `status` VARCHAR(16) NOT NULL DEFAULT 'started',
  `provider_ref` VARCHAR(100) NULL,
  `payout_ref` VARCHAR(120) NULL,
  `paid_out_by` BIGINT UNSIGNED NULL,
  `paid_out_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_payment_ref` (`tx_ref`),
  KEY `idx_payment_contract` (`contract_id`, `status`),
  CONSTRAINT `fk_payment_contract` FOREIGN KEY (`contract_id`) REFERENCES `contracts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
