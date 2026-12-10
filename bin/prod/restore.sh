#!/bin/sh
# Put a database backup back. This REPLACES everything in the shop's database.
#   sh bin/prod/restore.sh ~/osuthuru-backups/db_2026-12-01_0230.sql.gz
#   sh bin/prod/restore.sh --yes <file>      skip the question (for scripts and tests)
# Uploaded files are restored separately; see docs/RUNBOOK.md.
set -eu
cd "$(dirname "$0")/../.."

yes=no
if [ "${1:-}" = "--yes" ]; then yes=yes; shift; fi
file=${1:?usage: sh bin/prod/restore.sh [--yes] path/to/db_YYYY-MM-DD_HHMM.sql.gz}
[ -f "$file" ] || { echo "No such file: $file" >&2; exit 1; }
gunzip -t "$file" || { echo "$file is not a complete backup." >&2; exit 1; }

compose() { docker compose -f "${COMPOSE_FILE:-docker-compose.prod.yml}" "$@"; }

if [ "$yes" != yes ]; then
    printf 'This replaces ALL data in the database with %s.\nType restore to continue: ' "$file"
    read -r answer
    [ "$answer" = "restore" ] || { echo "Nothing was changed."; exit 1; }
fi

gunzip -c "$file" | compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot "$MYSQL_DATABASE"'
echo "Restored from $file"
