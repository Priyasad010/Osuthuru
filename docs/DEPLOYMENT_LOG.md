# Deployment log

Short and honest: what was done, what went wrong, what fixed it. Add a row each time something real happens.

## Where the shop runs

| Where | State on 2026-12-10 |
|---|---|
| Shared hosting (alwaysdata free, no Docker, no Python service): https://osuthuru.alwaysdata.net | Running. Installed with [HOSTING_ALWAYSDATA.md](HOSTING_ALWAYSDATA.md). Cash on delivery and bank transfer only. |
| Server with Docker, HTTPS and nightly backups ([HOSTING.md](HOSTING.md), Oracle Cloud Always Free) | **Not deployed yet.** Needs a cloud account with card verification. Fill in the checklist below when done. |

## Problems met and how they were fixed

| Date | Problem | Fix |
|---|---|---|
| 2026-12-01 | PayHere refused `osuthuru.alwaysdata.net` ("Sub Domains not allowed"), so PayHere cannot run on the free host | PayHere is shown from a development PC (`localhost` is registered; a Cloudflare tunnel receives the notification). The live site offers cash on delivery and bank transfer. A real domain would allow PayHere there |
| 2026-12-01 | A demonstration order e-mail bounced: `.invalid` addresses cannot receive mail | `Mailer` no longer sends to `.invalid` addresses through a real mail server (test in `AccountMailTest`) |
| 2026-12-10 | The public repository still held the V1 code with a database dump and a plaintext admin password | `legacy/` moved to a private archive and removed from the repository. **The files remain in older commits**; the exposed passwords must be treated as public and changed wherever they were used |

## Checklist for the Docker server (not done yet)

- [ ] VM created (Ubuntu 24.04, Ampere A1), ports 80/443 open, SSH limited to one address
- [ ] Docker installed, repository cloned
- [ ] `sh bin/prod/make_env.sh <domain> <admin email>`, then `sh bin/prod/deploy.sh --first`
- [ ] `MAIL_HOST` set and `bin/test_mail.php` sent
- [ ] Nightly backup in `crontab` (`30 2 * * * cd ~/Osuthuru && sh bin/prod/backup.sh >> ~/backup.log 2>&1`)
- [ ] Restore test repeated on the server
- [ ] Screenshots: `docker compose ps` and the HTTPS padlock

## Restore test (local stack)

Run on the development stack (`COMPOSE_FILE=docker-compose.yml`), not on a server. It proves the scripts `bin/prod/backup.sh` and `bin/prod/restore.sh`; it does not prove the server setup.

```text
Date: 2026-12-10 18:18  Stack: docker-compose.yml (local, not a server)
1. before:         users=7 orders=102 products=17 batches=5
2. marker added:   this row proves the restore works
3. backup:
     Old assistant chat removed.
     Backup written to /tmp/osuthuru-restore-test
     db_2026-12-10_1818.sql.gz
     uploads_2026-12-10_1818.tar.gz
4. marker deleted: rows=0
5. restore:
     Restored from db_2026-12-10_1818.sql.gz
6. marker after:   this row proves the restore works
7. after:          users=7 orders=102 products=17 batches=5
8. broken file:    exit code 1 (refused)
9. answer 'no':    exit code 1 (nothing changed)
```

Result: the deleted row came back and the table counts were the same. A broken file and a wrong answer to the question were both refused without touching the database.
