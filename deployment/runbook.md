# Runbook

## Start

    cp .env.example .env     # then change every value
    docker compose up --build

The backend container runs migrations and creates the first admin on every start.
Both steps are safe to repeat.

## Backup and restore

    deployment/backup.sh /safe/place          # run daily
    gunzip -c db-<stamp>.sql.gz | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'

Test a restore on a spare machine before you rely on the backups.

## Logs

Every log line and every API error body carries a correlation id. Ask the user for the
id shown with the error, then search the backend logs for it.

TODO: production notes (HTTPS, COOKIE_SECURE=true, reverse proxy, secrets manager).
