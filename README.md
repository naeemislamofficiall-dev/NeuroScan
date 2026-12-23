# NeuroCare Screening Support

Brain MRI tumor screening **decision-support** web app. It suggests; a Radiologist decides.
This repository is the project skeleton: login, roles, database, mock AI flow and page
layouts work. Most business logic is still a stub (see "Stubs and TODOs").

Stack: Next.js (App Router) + TypeScript + Tailwind, FastAPI + SQLAlchemy 2 + Alembic,
PostgreSQL, ONNX Runtime, Docker Compose.

## Run with Docker

```bash
cp .env.example .env        # then change every value
docker compose up --build
```

- App: http://localhost:3000 (log in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`)
- API docs: http://localhost:8000/api/docs

The backend container runs the Alembic migration and creates the first admin on start. Both are
safe to repeat.

## Run without Docker

```bash
# backend (Python 3.11, needs a PostgreSQL URL in DATABASE_URL; SQLite also works for a quick try)
cd backend
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
export JWT_SECRET=<32+ random chars> SEED_ADMIN_PASSWORD=<10+ chars, letter and number>
alembic upgrade head
python -m scripts.seed_admin
uvicorn app.main:app --reload

# frontend
cd frontend
npm ci
npm run dev
```

## Test and lint

```bash
cd backend && pytest -q                          # auth, lockout, RBAC, storage, mock predictor
black --check backend ml && ruff check backend ml --config backend/pyproject.toml
cd frontend && npm run lint && npm run format:check && npm run typecheck && npm test && npm run build
cd frontend && npm run e2e                       # needs the full stack running
pre-commit install                               # black, ruff, eslint, prettier, detect-secrets
```

`docs/api.md` is generated: `cd backend && python -m scripts.generate_api_docs`.

## Layout

```
frontend/   Next.js app            backend/    FastAPI app, alembic/, tests/
ml/         training, inference    docs/       api, architecture, evaluation, manual
deployment/ Dockerfiles, backup    storage/    uploads, overlays, PDFs (gitignored)
```

## Data rules

- Public datasets only (Kaggle / Figshare). Never put real patient data in this repository,
  in tests, in screenshots or in demos.
- Never commit datasets, model weights (`*.onnx`, `*.pt`), DICOM/NIfTI files, `.env` or secrets.
- Only load ONNX files you exported yourself. Never load unknown `.pkl` files.

## Safety wording

Use "Tumor suspected", "AI suggestion: Possible Glioma", "No tumor suspected by AI". Say
"model score", not "probability". A test fails the build if forbidden phrases appear.

## AI model

`PREDICTOR_BACKEND=mock` (default) uses a fake predictor that ignores the image content. Never
use it for real decisions. To use the trained model, put `classifier_v1.onnx` in `ml/models/`
(see `ml/README.md` to train it on Colab) and set in `.env`:

```
PREDICTOR_BACKEND=onnx
MODEL_PATH=/app/ml/models/classifier_v1.onnx
MODEL_VERSION=classifier_v1
```

Then restart the backend. The result page shows the model version, so you can see which one ran.
Evaluation numbers and their limits: `docs/evaluation-report.md`.

Patients, scan upload, analysis, protected image/heatmap files, review, re-analyze and the
dashboard use the real backend. The frontend still shows sample data (with a banner) for
endpoints that return `501`.

## Stubs and TODOs

- Backend `501`: reports (list, download, generate PDF), admin users, audit log. `report_service.py` is a stub.
- Backend TODO: duplicate patient warning, duplicate file warning.
- ML: the exported ONNX returns scores only, so there is no heatmap yet. `gradcam.py` is a stub.
- Search for `TODO` to find the rest.

## Known limitations

- No trained model. The mock predictor returns fake results, never use it for real decisions.
- Public datasets have no patient id, so patient-level splits are impossible and leakage may
  exist. Models trained on them may perform worse on real hospital MRI.
- The Grad-CAM heatmap is an attention map, not a tumor boundary.
- After 5 wrong passwords an existing account is locked; unknown emails are never locked, so an
  attacker could tell them apart after 5 tries. Add IP-based rate limiting before go-live.
- No CSRF token. Protection is `SameSite=Lax` cookies and JSON-only writes; review before
  deploying across sites.
- Set `COOKIE_SECURE=true` behind HTTPS.
- DICOM, segmentation, model registry and MFA are Phase 2.
