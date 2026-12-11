#!/bin/sh
# Daily backup of the database and uploaded files. Run from the repository root.
# Usage: deployment/backup.sh /path/to/backup-dir
set -e
target="${1:?usage: backup.sh <backup-dir>}"
stamp="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$target"
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$target/db-$stamp.sql.gz"
docker compose run --rm --no-deps -T -v "$target:/backup" --entrypoint tar backend czf "/backup/storage-$stamp.tar.gz" -C /app/storage .
