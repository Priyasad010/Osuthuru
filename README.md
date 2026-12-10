# Osuthuru

> Herbal and Ayurvedic e-commerce platform for Sri Lanka, in English and Sinhala.
> *Know your body → Find the right herb → Verify it is genuine → Buy safely*

**Live demo:** https://osuthuru.alwaysdata.net · **Demo admin:** see [Quick start](#quick-start) (the demonstration site uses sample data; please do not place real orders).

![Home page](docs/screenshots/home.jpg)

## Features
| Area | What it does |
|---|---|
| Shop | Catalogue, cart, cash on delivery, bank transfer, PayHere (sandbox) and Stripe card payment (needs keys), delivery fees by district, coupons, order timeline and emails, invoices, wishlist and back-in-stock alerts |
| Herb knowledge | Bilingual herb dictionary, health topics, search with autocomplete, "did you mean" and voice search |
| Dosha quiz and safety checker | Prakriti quiz with product suggestions; warnings before payment. Safety answers are never stored |
| Traceability | Product batches, QR labels and a public Genuine / Expired / Recalled page |
| Assistant | Chat that answers only from the shop's own data, with a fallback when no AI key is set |
| Recommendations and forecasts | Python service with a PHP fallback; 30-day sales forecast and days to stock-out |
| Admin | Dashboard, CSV/PDF reports, orders, customers, catalogue, reviews, blog, seasonal picks |
| Installable app | Works as a PWA with an offline herb dictionary |

| | |
|---|---|
| ![Products](docs/screenshots/products.jpg) | ![Admin dashboard](docs/screenshots/admin-dashboard.jpg) |
| ![Sales reports](docs/screenshots/admin-reports.jpg) | <img src="docs/screenshots/verify-phone.jpg" width="240" alt="Verify page on a phone"> <img src="docs/screenshots/quiz-phone.jpg" width="240" alt="Quiz on a phone"> |

Screenshots show demonstration data.

## Architecture
```mermaid
flowchart LR
    B[Browser / installed app] -->|HTTP| W[PHP 8.3 + Apache]
    W -->|PDO| D[(MySQL 8)]
    W -->|JSON, 3 s limit, fallback| M[Python FastAPI]
    M -->|read-only user| D
    W -->|server side only| L[Gemini API]
    W -->|signed notification| P[PayHere]
    W --> S[Stripe]
    W --> E[SMTP / Mailpit]
```
- **Web app**: PHP 8.3 without a framework, PSR-4 classes in `src/`, routes in `public/index.php` and `routes/`, templates in `templates/`
- **Database**: MySQL 8, numbered migrations in `database/migrations/` ([ER diagram](docs/ERD.md))
- **Intelligence**: Python 3.12 FastAPI in `ml/`
- **Front end**: Bootstrap 5.3, vanilla JavaScript, Chart.js

## Quick start
```bash
git clone https://github.com/Priyasad010/Osuthuru.git
cd Osuthuru
cp .env.example .env
docker compose up -d --build
docker compose exec web composer install
docker compose exec web php bin/migrate.php
docker compose exec web php bin/seed.php --demo
docker compose exec web php bin/grant_ml_user.php
docker compose exec web php bin/create_admin.php
```
Open http://localhost:8080. The admin area is at `/admin/login`; `create_admin.php` uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` (change the password).

- `seed.php` loads the catalogue. Add `--demo` for demonstration customers, 30 days of orders, batches, quiz, safety samples and reviews. It refuses to load demo data when `APP_ENV=production`.
- Demo customers: `nimali@demo.invalid`, `kasun@demo.invalid`, `fathima@demo.invalid`, password `DemoPass123!`.
- **All health, safety and dosha text in the demo data is placeholder text marked DEMO or SAMPLE. It is not medical information.**

| Service | Address |
|---|---|
| Website | http://localhost:8080 (also reachable from your network) |
| Mail inbox (Mailpit) | http://localhost:8025 |
| ML service | http://localhost:8000/health |
| MySQL | `localhost:3306`, user `app`, database `osuthuru` |

Only the website is reachable from the network; the others listen on `127.0.0.1`.

### E-mail
By default no e-mail leaves the computer: verification and password-reset messages arrive in Mailpit (http://localhost:8025), and the sign-in pages say so. To deliver to real inboxes, set these in `.env` (Gmail needs an [app password](https://myaccount.google.com/apppasswords), typed without spaces):

```
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=you@gmail.com
MAIL_PASS=your-app-password
MAIL_FROM=you@gmail.com
```
On Windows, `pwsh bin/set_mail_password.ps1` writes the app password for you without showing it. Then check with `docker compose exec web php bin/test_mail.php you@gmail.com`. Links in the e-mails use `APP_URL`. Tests always use Mailpit.

## Hosting
To put the shop on a server with HTTPS, follow [docs/HOSTING.md](docs/HOSTING.md) (in Sinhala; Oracle Cloud Always Free). It uses [docker-compose.prod.yml](docker-compose.prod.yml), which adds Caddy for certificates and publishes only ports 80 and 443. `bin/prod/make_env.sh` writes the settings, `bin/prod/deploy.sh` installs or updates, and `bin/prod/backup.sh` backs up the database and uploads.

**Without a card (shared hosting, non-commercial):** [docs/HOSTING_ALWAYSDATA.md](docs/HOSTING_ALWAYSDATA.md) installs on alwaysdata's free plan without Docker or the ML service, using the scripts in `bin/shared/`. Tests pass on MariaDB 10.11. `PROXY_IP_HEADER` in `.env` is only for a host whose own proxy overwrites that header; `bin/shared/check_site.php` verifies that visitors cannot fake their address.

## Tests
```bash
docker compose exec web composer test     # PHPUnit
docker compose exec ml pytest             # ML service
```
PHPUnit rebuilds separate test databases on every run (using `DB_ROOT_PASS`), so development data is not touched. GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the PHP syntax check, PHPUnit, a fresh install with demo data, and pytest. Browser tests (Playwright) live in `e2e/`: with the shop running and demo data loaded, run `cd e2e && npm ci && npx playwright install chromium && E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npx playwright test`; CI runs them in a separate job.

## Using a phone
1. In PowerShell run `pwsh bin/set_lan_url.ps1`. It sets `APP_URL` to this PC's network address (add `-Local` to undo).
2. Open that address on a phone on the same network. Print QR labels afterwards, and again if the address changes.
3. If the page does not load, allow inbound port 8080 in the firewall, on trusted networks only.

**Installing the app on a phone** needs a secure address, and a plain network address is not one.

*iPhone or Android, over Wi-Fi:* run `pwsh bin/setup_https.ps1`, then follow the four steps it prints. It serves the site on port 8443 with a certificate the phone must be told to trust. The signing key is deleted straight away. When you have finished, remove the profile from the phone and run `pwsh bin/setup_https.ps1 -Remove`.

*Android with a USB cable:* enable USB debugging on the Android phone, open `chrome://inspect/#devices` in Chrome on the PC, add a port forward `8080` → `localhost:8080`, then open `http://localhost:8080` on the phone and choose **Install app**. Voice search also needs `localhost` or HTTPS.

With `APP_DEBUG=true`, error details are visible to anyone on the network. In Docker, visitors may all appear to come from one address, which affects the assistant limit and duplicate-scan count during development.

## Using the features

### Dosha quiz and safety checker
- The quiz ships as an **unpublished draft**. Have it reviewed, then publish at `/admin/quiz`. Enter descriptions and tips there, and match products (strength 1 to 3) at `/admin/dosha`.
- Safety data is managed at `/admin/safety`. Only **published** entries are shown, and publishing requires a warning and its source.
- Safety answers stay in the visitor's session (and in the browser's `localStorage` if they ask). An `avoid` match must be acknowledged at checkout. Signed-in users can save quiz scores, not answers.

### QR traceability
- Create batches at `/admin/batches` and download label sheets. Each QR opens `/verify?t=...`.
- More than 50 different scanning addresses raise a duplicate warning. Confirmed orders take packs from the batch that expires first.

### Shop assistant
- Set `LLM_PROVIDER=gemini`, `LLM_MODEL=gemini-3.5-flash-lite` and `LLM_API_KEY` in `.env`, then check with `docker compose exec web php bin/test_llm.php`.
- If the main model is busy, slow or withdrawn, `LLM_FALLBACK_MODEL` (default `gemini-3.5-flash`) is tried within the same 15-second limit.
- The model receives only catalogue data and published safety notes. Limits: 500 characters, 20 questions per hour per address, 6 turns, 24-hour cache, 15-second timeout. Chat is deleted after 30 days.
- Review unmatched questions and topic words at `/admin/assistant`.

### Recommendations and forecasts
- The ML service reloads data every 15 minutes. If it is stopped or slow, PHP shows simpler SQL results.
- Its database user reads only the tables and columns it needs (`php bin/grant_ml_user.php`).
- Offline evaluation, on a separate database of **synthetic** orders ([results](ml/reports/recommender_eval.md)):
  ```bash
  docker compose exec web php bin/build_eval_db.php
  docker compose exec ml python -m app.evaluate --database osuthuru_eval
  ```

## Catalogue pictures and prices

Catalogue pictures are in `public/assets/images/catalog/`. Plant and background photographs come from Wikimedia Commons and are credited on `/credits`. Product pictures show the makers' packaging and were carried over from V1: **get the makers' or the photographer's permission before running a real shop.** Admin uploads still go to `public/uploads/` and replace the catalogue picture.

Where each price came from, and how sure we are, is listed in [docs/PRICE_SOURCES.md](docs/PRICE_SOURCES.md). On an existing install run `bin/migrate.php` and then `bin/seed.php` to get the pictures and the new products.

## Renaming an install made before November 2026

The shop was renamed to Osuthuru. A new install needs nothing special. For an older database: back it up, import the dump into a new database called `osuthuru`, set `DB_NAME=osuthuru` and the new `ADMIN_EMAIL` in `.env`, restart, run `bin/grant_ml_user.php`, and change the e-mail address of the existing row in the `admin` table. Logo and app icons are built from `docs/branding/` with `php bin/make_icons.php`.

## PayHere payments

1. Create a free account at [sandbox.payhere.lk](https://sandbox.payhere.lk). Copy the Merchant ID, and add your domain under the integrations settings to get its Merchant Secret.
2. Run `docker compose exec web php bin/shared/setup_payhere.php` (on a server: `php bin/shared/setup_payhere.php`) to put the keys in `.env` (never in git or in a chat). Each domain has its own Merchant Secret. Keep `PAYHERE_SANDBOX=true` for testing.
3. Checkout then offers PayHere. Test cards are listed in PayHere's documentation.

An order becomes **paid** only when PayHere's signed notification reaches `/payments/payhere/notify`; returning to the shop proves nothing. PayHere cannot reach `localhost`, so on a development PC the payment page works but the order stays unpaid. Test the whole flow on a public HTTPS address (`APP_URL`, or `PAYHERE_NOTIFY_URL`). If an order is paid after its stock ran out, or is charged back, the order timeline says so and an administrator must act. Refunds are made in the PayHere portal.

## Form checks

`src/Core/FormRules.php` and the services decide what is accepted. `public/assets/js/forms.js` shows the same rules next to each field in English or Sinhala; add a new form's fields to its `rules` list. Person and district names take letters and spaces only (no digits or symbols, so initials are written without dots). Phone numbers are ten digits starting with `0`; a pasted `+94` number is converted. New passwords need 8 to 72 characters with a letter and a number. The same script marks required fields, shows hints, a password checklist and a show-password button.

## Shop settings and pages

Sign in as an administrator and open **Shop Settings** to enter the bank account and contact details. **Bank transfer is offered only after the bank, account name and number are saved.** Nothing is invented: empty details are simply not shown.

`/privacy`, `/terms` and `/returns` are **drafts**. Check them (the return period and refund times are business decisions), edit the `page_...` entries in `lang/en.php` and `lang/si.php`, then tick the review box in Shop Settings to remove the draft notice. Contact page messages appear under **Messages**.

## Orders and payments

- Bank transfer, card and PayHere orders stay at Pending until paid. For a bank transfer, verify the slip, or press **Payment received** on the order.
- A paid order that is cancelled is listed as **Refund due** until an administrator returns the money and presses **Mark refunded**.
- Visitors can fill a cart; they sign in at checkout and the cart moves into the account.
- Customers can delete their account from the profile page once no order or refund is open. Orders are kept without personal details.
- An administrator can erase a customer from **Customers → (name) → Delete account**, confirmed with the customer's email and the administrator password. Unlike the customer's own deletion, this removes **their orders too**, so past sales reports change; back up first. Blocked while an order or refund is open.
- Administrators change their password under **Change Password**. `bin/create_admin.php` overwrites it with the value in `.env`.

## Security notes

Sign-in uses a server-side session cookie (`HttpOnly`, `SameSite=Lax`, `Secure` over HTTPS), not tokens kept by scripts. `src/Core/SessionGuard.php` checks it on every request: customers are signed out after 2 idle hours, administrators after 30 idle minutes on admin pages, and everyone after 1 day. A password change or reset, a block, `create_admin.php`, or **Sign out other devices** ends the other sessions of that account. The session id changes at each sign-in and ids the server did not issue are refused.

Folder listing is off. Bank slips cannot be opened by their address: an administrator views them through the application. Keep it that way if you move to another web server (Nginx ignores `.htaccess`).

## Behaviour to know about
- **Time**: the application and database work in Asia/Colombo.
- **Accounts**: email verification is required; five failed logins lock an email and address for 15 minutes; blocking a customer ends their access at once.
- **Orders**: stock returns once when an order is cancelled. Cancelled is final, delivered orders cannot be cancelled, and a paid cancelled order must be refunded manually. A product with orders cannot be deleted.
- **Reviews**: a customer reviews a product once, after delivery.
- **Languages**: shop, admin and emails are in English and Sinhala. PDF files (invoice, labels, reports) are English because the PDF library cannot shape Sinhala; the Sinhala invoice is a printable page.
- **PHP packages** live in the `vendor_data` Docker volume; run `composer install` after changing `composer.lock`.

## Before real use
- A qualified practitioner must review health content: `php bin/export_review_pack.php` writes `docs/review/practitioner_review.csv`.
- A native speaker must review Sinhala text: `docs/review/sinhala_content.csv` and, from `php bin/export_translations.php`, `docs/translation_review.csv`.
- Set real secrets, `APP_ENV=production` and `APP_DEBUG=false`, serve over HTTPS, and do not load demo data.

## Project phases
- [x] Phase 0: Foundation
- [x] Phase 1: Security and core fixes
- [x] Phase 2: Commerce for Sri Lanka
- [x] Phase 3: Herbal knowledge and bilingual search
- [x] Phase 4: Dosha quiz and safety checker
- [x] Phase 5: QR traceability and assistant
- [x] Phase 6: Python intelligence service
- [x] Phase 7: Admin analytics, PWA and quality

Not built (stretch items in the roadmap): leaf identification, review summaries, loyalty points and the recommendation click log.

Design notes: [docs/DESIGN.md](docs/DESIGN.md). Test cases: [docs/qa/TEST_CASES.md](docs/qa/TEST_CASES.md). Operations: [docs/RUNBOOK.md](docs/RUNBOOK.md) and [docs/DEPLOYMENT_LOG.md](docs/DEPLOYMENT_LOG.md). The full plan is in [docs/ROADMAP.md](docs/ROADMAP.md). For the presentation, follow the [viva demo guide](docs/DEMO_GUIDE.md) (Sinhala).

Customers get one email when an order is placed (card orders: when payment succeeds) and one for each later status change; in development they appear in Mailpit.
