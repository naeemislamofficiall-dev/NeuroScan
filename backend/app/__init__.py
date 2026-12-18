"""NeuroCare backend."""

import sys
from pathlib import Path

# The backend imports ml/inference. In Docker PYTHONPATH covers it; for a local run from
# backend/ the repository root is added here so `uvicorn app.main:app` just works.
_REPO_ROOT = Path(__file__).resolve().parents[2]
if (_REPO_ROOT / "ml").is_dir() and str(_REPO_ROOT) not in sys.path:
    sys.path.append(str(_REPO_ROOT))
