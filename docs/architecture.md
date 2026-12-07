# Architecture

```
 Browser
   |  HTTPS (cookie: neuroscan_session, httpOnly)
   v
+---------------------------+        +-----------------------------+
| frontend (Next.js :3000)  |  /api  | backend (FastAPI :8000)     |
| App Router, TypeScript    +------->| routers -> services -> DB   |
| rewrites /api/* to backend|        |   core: config, security,   |
+---------------------------+        |   permissions, errors, logs |
                                     |   services/inference_service|
                                     +------+-----------+----------+
                                            |           |
                          SQLAlchemy        |           | import
                                            v           v
                              +-----------------+   +-------------------------+
                              | PostgreSQL      |   | ml/inference            |
                              | users, patients,|   |  predict(image_bytes)   |
                              | scans,          |   |  MockPredictor (default)|
                              | predictions,    |   |  OnnxPredictor (.onnx)  |
                              | reviews,        |   |  uses ml/src/preprocess |
                              | reports,        |   +-------------------------+
                              | audit_logs      |
                              +-----------------+
                              storage/ (disk, random UUID names, never public)
                                uploads/ overlays/ masks/ reports/
```

## Rules the code enforces

- The backend checks the role on every request. Hiding a button is not security.
- Images, overlays, masks and PDFs are only served by authenticated endpoints.
- `predictions` holds AI output and is never edited. `reviews` holds the doctor's opinion.
  Re-analyze adds a new prediction row and marks the old one `is_latest = false`.
- `audit_logs` is append only: an ORM guard blocks update/delete, and on PostgreSQL a trigger
  blocks raw SQL too.
- Sessions: a JWT cookie that renews on every request, so 30 idle minutes ends the session.
- Preprocessing lives in one place (`ml/src/preprocess.py`) and is used by training and inference.

## Request flow (target, once built)

1. Technician uploads an image: `POST /api/scans` validates it, stores it under a UUID name.
2. `inference_service.predictor().predict(bytes)` returns detection, class, scores, uncertainty
   flag, heatmap path and model version. A `predictions` row is saved, status `pending_review`.
3. Radiologist opens `/scans/{id}`, saves a review, status becomes `reviewed`.
4. A report PDF is generated. Without a review it carries the watermark `NOT REVIEWED BY DOCTOR`.
