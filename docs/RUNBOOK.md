# Osuthuru runbook (server with Docker)

For the server described in [HOSTING.md](HOSTING.md). Run everything in `~/Osuthuru`. Shorthand used below:

```sh
alias dc='docker compose -f docker-compose.prod.yml'
```

(The shared-hosting install in [HOSTING_ALWAYSDATA.md](HOSTING_ALWAYSDATA.md) has no Docker; use its own scripts in `bin/shared/`.)

## Deploy

```sh
cd ~/Osuthuru
sh bin/prod/backup.sh          # always back up first
git pull --ff-only
sh bin/prod/deploy.sh          # build, composer install, migrate, restart
```

First installation only: `sh bin/prod/make_env.sh <domain> <admin email>`, then `sh bin/prod/deploy.sh --first`.
Check afterwards: `dc ps` (all services Up), the site opens over HTTPS, `dc exec web php bin/test_mail.php you@example.com`.

## Rollback

Code only; the database is not rolled back automatically.

```sh
cd ~/Osuthuru
git fetch --tags
git checkout v1.0.0            # the last good tag (or a commit id)
sh bin/prod/deploy.sh
```

- Migrations only add to the database and are never edited, so older code normally runs on the newer schema. If the new release changed data in a way the old code cannot read, also restore the backup taken before the deploy (next section).
- To go forward again: `git checkout main && git pull --ff-only && sh bin/prod/deploy.sh`.

## Restore

**This replaces all data in the database.** Take a fresh backup first if the site is still running: `sh bin/prod/backup.sh`.

```sh
ls ~/osuthuru-backups                                  # pick a file
sh bin/prod/restore.sh ~/osuthuru-backups/db_2026-12-01_0230.sql.gz
```

It checks the file, asks you to type `restore`, then loads it. Add `--yes` to skip the question in a script.

Uploaded files (pictures, bank slips) are a separate archive from the same time:

```sh
tar -xzf ~/osuthuru-backups/uploads_2026-12-01_0230.tar.gz -C public
dc exec web sh -c 'chown -R www-data:www-data public/uploads'
```

Backups are kept 14 days on the server and vanish with it: copy `~/osuthuru-backups` to another machine every week.

**Restore test:** [DEPLOYMENT_LOG.md](DEPLOYMENT_LOG.md#restore-test-local-stack) records one made on the development stack (backup, delete a row, restore, row back). Repeat it on the server after the first deploy; it has not been run there yet.

## Logs

```sh
dc logs -f web                 # PHP and Apache (follow; Ctrl+C to stop)
dc logs --tail 100 web
dc logs caddy                  # certificates and HTTPS
dc logs db
dc logs ml                     # Python service (the shop works without it)
cat ~/osuthuru-backup.log      # the nightly backup
```

Payment trouble: search the web log for `PayHere` (`notification refused: Signature does not match` means the Merchant Secret in `.env` is not the one for this domain).

## Common failures

| Symptom | Likely cause | Fix |
|---|---|---|
| Site does not open | Ports 80/443 closed, DNS wrong, a container is down | Open them in the cloud firewall and on the server; `dc ps`; `dc up -d` |
| Certificate error | The domain does not point at this server yet | Fix DNS, then `dc restart caddy`; read `dc logs caddy` |
| Error page (500) | PHP error or bad `.env` | `dc logs --tail 50 web`; fix `.env`; `dc restart web` |
| Database connection refused after a reboot | `db` still starting | Wait for `dc ps` to show it healthy; `dc restart web` |
| Customers get no e-mail | `MAIL_*` empty or wrong, Gmail needs an app password | `dc exec web php bin/test_mail.php you@example.com`; fix `.env`; `dc restart web` |
| PayHere orders stay unpaid | Notification cannot reach `/payments/payhere/notify`, or the Merchant Secret is for another domain | Public HTTPS address in `APP_URL`; check the web log; PayHere does not accept subdomains of free hosts |
| Product pictures or slips missing | `public/uploads` not owned by `www-data` | `dc exec web sh -c 'chown -R www-data:www-data public/uploads'` |
| Recommendations and forecasts look plain | The Python service is down; the shop uses its PHP fallback by design | `dc logs ml`; `dc restart ml` |
| `git pull` refuses | Local edits on the server | `git status`; keep the server clean; stash or discard the edit, then pull again |
| Disk full | Old backups, Docker images | `du -sh ~/* /var/lib/docker`; `docker system prune` (images only, never `--volumes`) |
