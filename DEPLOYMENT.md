# Deploying Pamsika to Bluehost shared hosting

The site is plain files plus PHP, so it runs on any Bluehost shared (cPanel) plan with PHP 8.1+ and MySQL. Nothing runs Node on the server.

```
/home/<cpanel-user>/
├── private/
│   └── pamsika-config.php      ← secrets: database, admin login, email (chmod 600)
└── public_html/                ← contents of out/ after `npm run build`
    ├── .htaccess               ← HTTPS, security headers, caching, clean URLs
    ├── index.html, adlab/, faq/, …   (pre-rendered pages)
    ├── admin/                  ← dashboard (sign-in required)
    ├── api/                    ← PHP: enquiry, analytics beacon, admin API
    ├── sitemap.xml, robots.txt, llms.txt
    └── _next/, media/, fonts/, brand/, og/
```

## First deployment

### 1. Create the database (cPanel → MySQL Databases)
1. Create a database, e.g. `pamsika` (cPanel prefixes it: `cpaneluser_pamsika`).
2. Create a user with a long random password.
3. Add the user to the database with **ALL PRIVILEGES**.
4. Open **phpMyAdmin**, select the database, choose **Import**, and upload `database/schema.sql`.

### 2. Create the private config
1. In **File Manager**, go to your home folder (one level *above* `public_html`) and create a folder named `private`.
2. Upload `private/pamsika-config.php.example` into it and rename it to `pamsika-config.php`.
3. Edit it:
   - `db`: the database name, user and password from step 1 (host stays `localhost`).
   - `app.url`: your live address, e.g. `https://pamsika.com`.
   - `app.hash_salt`: a long random string. On your computer run `php -r "echo bin2hex(random_bytes(32));"`, or use any password generator for 64 characters.
   - `app.secret_key`: a second, different 64-character random string (same command). It encrypts authenticator-app secrets, so **never change it** once people have signed up, or every authenticator app has to be set up again.
   - `mail`: put a [Brevo](https://www.brevo.com) API key in `brevo_api_key` (free plan, 300 emails a day) and a sender address you verified there in `from`. Sign-up, password reset and new-device emails go through it. Without a key the site falls back to Bluehost's own mail, which often lands in spam.
   - `storage`: where creators' uploads go. `local` (the default) keeps them in `public_html/uploads`. When you update the site, **never delete that folder**. For growth, switch to `r2`: create a free Cloudflare R2 bucket, an API token with Object Read & Write, connect a custom domain (for example `media.pamsika.com`) to the bucket, fill in the `r2_*` keys, and make sure that domain is in the Content-Security-Policy line in `.htaccess`.
   - `detection`: the off-platform deal rules always run and only open cases in **Admin → Trust**; a person decides every warning, suspension or ban. `ai_check` adds an optional second opinion from Claude on high-scoring messages. It stays `false` until you add an Anthropic API key and decide you want message excerpts sent to it.
   - `payments`: leave it off for now. While it is off, a client pays the creator directly using the payout details the creator adds when accepting a contract, then records the payment in the contract. To switch on later: have the lawyer approve the payments section of the terms (holding client money may need a licensed partner), add the PayChangu secret key and webhook secret, point the PayChangu webhook at `/api/payments/webhook.php`, test with PayChangu's test keys, then use **Admin → Payments**. Payouts to creators are recorded there by hand, with the transfer reference.
   - `security.admin_requires_passkey`: leave `true`. Admins then need a passkey sign-in (fingerprint, face or screen lock) to open the dashboard.
   - `security.turnstile_site_key` and `security.turnstile_secret_key`: the bot check on sign-up, forgot password and the enquiry forms. In the Cloudflare dashboard open **Turnstile → Add widget**, name it Pamsika, add the hostname `pamsika.com`, keep the **Managed** mode, then paste the **Site Key** and **Secret Key** here. While both are empty the forms work without the check, so add them before launch.
   - `security.trusted_proxies`: leave it out. The site then believes the visitor-address header only from Cloudflare's published ranges (built in). If you ever take the site off Cloudflare, set it to `[]`.
   - `notify`: where new-enquiry emails go (`to`) and a mailbox on your domain to send from (`from`). Create the `from` mailbox in cPanel → Email Accounts so the mail isn't flagged as spam.
4. Set its permissions to **600** (File Manager → Permissions).

### 3. Build the site
On your computer (Node 22+):
```bash
cp .env.production.example .env.production   # set NEXT_PUBLIC_SITE_URL to the live address
npm ci
npm run build                                # writes the full site to out/
```
Or download the `public_html` artifact from the latest green GitHub Actions run (it is built with the default `https://pamsika.com` address; build locally if your domain differs).

### 4. Upload
1. Zip the **contents** of `out/` (not the folder itself). On macOS/Linux: `cd out && zip -r ../site.zip . && cd ..`. Hidden `.htaccess` files must be included.
2. In File Manager open `public_html`, upload `site.zip`, then **Extract**. Delete the zip afterwards.

### 4b. If pamsika.com is the account's main domain and the site sits in a subfolder
On Bluehost the main domain always uses `public_html`. If other domains on the account have their own folders inside `public_html`, keep Pamsika in a folder of its own too (for example `public_html/pamsika`), extract the site there, and send pamsika.com to it from `public_html/.htaccess`:
1. In File Manager (Settings → **Show hidden files**), right-click `public_html/.htaccess` → **Copy** → name it `.htaccess-backup-before-pamsika`. If there's no `.htaccess`, create one.
2. **Edit** it and paste this at the very top, above any lines already there. Keep Bluehost's own lines (for example the PHP version handler), and remove any old WordPress block that served pamsika.com from the root.
```apache
# BEGIN Pamsika
# pamsika.com and www.pamsika.com are served from the "pamsika" folder.
# Other domains on this account are not touched.
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteCond %{HTTP_HOST} ^(?:www\.)?pamsika\.com$ [NC]
    RewriteCond %{REQUEST_URI} !^/(?:\.well-known|cgi-bin)/
    RewriteCond %{REQUEST_URI} !^/pamsika(?:/|$)
    RewriteRule ^(.*)$ pamsika/$1 [L]
</IfModule>
# END Pamsika
```
If you named the folder something else, change `pamsika` in the last two lines. The rewrite is internal: the address bar never shows the folder, and `pamsika.com/pamsika/...` redirects to the plain address. The site's own `.htaccess` (inside the folder) works out where it lives by itself, so HTTPS, `www`, clean URLs, the 404 page and the Coming soon switch work the same as at the root. `.well-known` stays in `public_html` so AutoSSL keeps working. The private config still goes in `~/private/` (the API looks one and two levels above its folder).

### 5. Turn on HTTPS
cPanel → **SSL/TLS Status** → run AutoSSL for the domain (Bluehost's free certificate). The `.htaccess` redirects every request to HTTPS and adds HSTS once it is live.

### 5b. Put Cloudflare in front (free plan)
1. Add `pamsika.com` to Cloudflare and change the domain's nameservers at your registrar to the two Cloudflare gives you.
2. **DNS:** keep the `A` record for `pamsika.com` and the `CNAME` for `www` pointing at Bluehost, with the orange cloud (Proxied) on. Leave mail records (`MX`, and any `mail` or `autodiscover` names) grey (DNS only).
3. **SSL/TLS → Overview:** choose **Full (strict)**. Do this only after AutoSSL (step 5) has issued Bluehost's certificate. Never use **Flexible**: Bluehost would then see plain HTTP, the HTTPS redirect can loop, and sign-in cookies lose their Secure flag.
4. **SSL/TLS → Edge Certificates:** turn on **Always Use HTTPS**. Leave HSTS off in Cloudflare; the site already sends it.
5. **Caching → Configuration:** keep the default **Standard** caching level. Cloudflare doesn't cache the PHP pages or `/api/` because they send `no-store` or a 60-second limit.
6. **Turnstile:** create the widget (see `security.turnstile_*` in step 2).
7. Why this matters: rate limits (sign-ups, sign-in tries, enquiries) count per visitor. The API reads the visitor's real address from Cloudflare's `CF-Connecting-IP` header, but only when the request really came from a Cloudflare address. Cloudflare's list of addresses is at https://www.cloudflare.com/ips/. It rarely changes; if it does, copy the new ranges into `security.trusted_proxies`.

### 6. Check it works
- `https://your-domain/api/health.php` should show `"cloudflare":true` once Cloudflare is in front. `false` means requests are reaching Bluehost directly (the orange cloud is off), or Cloudflare has new addresses (see 5b).
- `https://your-domain/api/health.php` should show `{"ok":true,…}`. A 503 means the config file or database details are wrong.
- Send a test enquiry from **Start a campaign**. You should get a `PAM-…` reference and an email.
- Create your admin account. In cPanel → **Terminal** (or over SSH), upload `tools/create-admin.php` to your home folder (not `public_html`) and run `PAMSIKA_CONFIG=~/private/pamsika-config.php php ~/create-admin.php you@example.com 'Your Name'`, then delete the file. It prints a one-time password. Sign in at `https://your-domain/account/sign-in/` with it, set up an authenticator app, save the recovery codes, add a passkey on the **Security** page, change the password there, then sign out and sign in again with the passkey.
- Open `https://your-domain/admin/`. The enquiry appears under **Leads**; visits appear under **Analytics** within a minute (your own visits count unless your browser sends Do Not Track).
- `https://your-domain/api/inc/bootstrap.php` must return **403**.

### 7. Tell search engines
- Google Search Console: add the domain, then submit `https://your-domain/sitemap.xml`.
- Bing Webmaster Tools: import from Search Console (Bing also powers several AI assistants).
- Create or update the Google Business Profile with the same name, phone and address as the site.

## Coming soon and maintenance switch
**Admin → Site** has three settings: **Live**, **Coming soon** and **Maintenance**.
- **Coming soon** shows every visitor the "We know people who are almost done" page (status 200, search engines asked not to index it). **Maintenance** shows "Someone asked for one small change" with status 503 and `Retry-After`, so Google waits instead of dropping pages.
- Sign-in (`/account/sign-in/`), the dashboard (`/admin/`), the API, images and fonts keep working. You see the real site: opening the dashboard gives your browser a pass for 30 days.
- **Preview link:** copy it from Admin → Site and send it to anyone who should see the real site while it's switched off (for example your lawyer or a tester). **New link** shuts old ones out.
- After you switch, the dashboard checks the home page as a signed-out visitor and says whether it worked. If it says visitors still get the full site, the server isn't reading `api/state/`: make sure the new `.htaccess` was uploaded.
- **First upload before launch:** upload the site, sign in at `/account/sign-in/`, open `/admin/` → **Site** → **Coming soon**. Or, without signing in: in File Manager create a file `public_html/api/state/site-mode` containing the text `coming-soon` (or `maintenance`). Delete that file to go live.
- The switch is stored as files in `public_html/api/state/`, not in the database, so it works even when the database is down. When you update the site, upload over the top and **don't delete that folder**, or the site goes live.
- The 404 page ("We asked around") is part of every build; nothing to switch.

## Updating the site
Rebuild (`npm run build`) and upload the contents of `out/` again, overwriting files. For a big update, switch on **Maintenance** first and back to **Live** after. The database and `private/` folder are never touched by a deploy. If a release changes `database/schema.sql`, its new statements are safe to re-run (`IF NOT EXISTS`).

## Notes
- **Indexing:** production builds are indexable. For a staging copy, build with `NEXT_PUBLIC_ALLOW_INDEXING=false`.
- **www vs bare domain:** `.htaccess` redirects `www.` to the bare domain. If you prefer `www`, swap that rule and set `NEXT_PUBLIC_SITE_URL` to the `www` address.
- **Analytics privacy:** no cookies, no IP addresses stored, Do Not Track and Global Privacy Control respected, bots ignored. A visitor is counted once per day with a hash that rotates daily. This is why no cookie banner is needed for analytics; confirm with your own privacy advice.
- **Spam:** forms use a honeypot, same-origin checks and a per-IP limit (6 per hour by default, `security.enquiries_per_hour`). Admin sign-in locks for 15 minutes after 5 failures.
- **Backups:** cPanel → Backup covers files and the MySQL database. Export leads any time from the dashboard (CSV).
