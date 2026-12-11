#!/bin/sh
# Migrate, make sure the first admin exists, then start the API.
set -e
alembic upgrade head
python -m scripts.seed_admin
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
