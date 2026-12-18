# Runbook

For the person who runs the system. Everything here uses Docker Compose from the repo root.

## Services

| Service | Port | Purpose |
| --- | --- | --- |
| frontend | 3000 | Web app (Next.js). Open http://localhost:3000 |
| backend | 8000 | API (FastAPI). Health check: http://localhost:8000/health |
| db | internal | PostgreSQL 16, data in the `pgdata` volume |

Uploaded images, overlays and PDF reports are in the `storage_data` volume. They are never
public. The app serves them only to logged-in users.

## Start, stop, update

    docker compose up --build        # start (first time or after a code change)
    docker compose up -d             # start in the background
    docker compose ps                # status and health
    docker compose down              # stop, keeps the data
    docker compose down -v           # stop and DELETE all data (database and files)

Docker Desktop must be running before any of these.

## Configuration

Copy `.env.example` to `.env` and change every value. Never commit `.env`.

- `JWT_SECRET`: at least 32 random characters. Changing it logs everyone out.
- `COOKIE_SECURE=true` when the site is served over HTTPS.
- `PREDICTOR_BACKEND=onnx` with `MODEL_PATH` and `MODEL_VERSION` uses the real model in
  `ml/models/`. `mock` is a fake predictor for demos and tests.
- `CONFIDENCE_THRESHOLD` is the review threshold on the model score.
- `LOGIN_MAX_ATTEMPTS` and `LOGIN_LOCK_MINUTES` control account lockout.

Restart the backend after you change `.env`:

    docker compose up -d --force-recreate backend

## Logs and the correlation id

Every error answer has a correlation id. The web page shows it as "Reference". Find the
matching log lines:

    docker compose logs backend --since 1h | Select-String "PUT-THE-ID-HERE"

## Backup

Database (custom format file):

    docker compose exec db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB" -f /tmp/backup.dump'
    docker compose cp db:/tmp/backup.dump .\backup.dump

Files (images and reports):

    docker compose cp backend:/app/storage .\storage-backup

Backups contain patient data. Keep them encrypted and off the repo. Never commit them.
Back up the database and the files together, so every scan row has its file.

## Restore

Restore into a fresh, empty database:

    docker compose cp .\backup.dump db:/tmp/backup.dump
    docker compose exec db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner /tmp/backup.dump'
    docker compose cp .\storage-backup\. backend:/app/storage

## Common problems

| Problem | Fix |
| --- | --- |
| "failed to connect to the docker API" | Start Docker Desktop and wait until the engine runs. |
| Port 3000 or 8000 already in use | Stop the other program, or change the port in `docker-compose.yml`. |
| Backend not healthy | `docker compose logs backend`. Usually a wrong value in `.env`. |
| A user is locked | Wait `LOGIN_LOCK_MINUTES`, or an admin sets a new temporary password in User management. |
| Everybody gets "Too many login attempts" | The limit is per IP address. Behind a proxy all users share one address. Raise `LOGIN_IP_MAX_ATTEMPTS` and fix the proxy setup. |
| Report or image shows "file not found" | The file is missing from the `storage_data` volume. Restore the files backup. |
| Old data or banner after an update | Hard refresh the browser (Ctrl+Shift+R). |

## Security rules

- Change the seeded admin password at first login.
- Serve the site over HTTPS in any real use, and set `COOKIE_SECURE=true`.
- The audit log table blocks UPDATE and DELETE in PostgreSQL. Do not remove that trigger.
- Do not use real patient data in development or tests.