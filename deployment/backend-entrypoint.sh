#!/bin/sh
# Migrate, make sure the first admin exists, then start the API.
set -e
alembic upgrade head
python -m scripts.seed_admin
if [ "$SEED_DEMO" = "true" ]; then
  python -m scripts.seed_demo && python -m scripts.attach_demo_images || echo "demo seed failed"
fi
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
