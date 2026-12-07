"""Bridge between the API and the ml/inference package."""

from functools import lru_cache

from ml.inference import Predictor, get_predictor

from app.core.config import get_settings


@lru_cache
def predictor() -> Predictor:
    """Loaded once per process. PREDICTOR_BACKEND selects mock or onnx."""
    settings = get_settings()
    return get_predictor(
        backend=settings.predictor_backend,
        model_path=settings.model_path,
        model_version=settings.model_version,
        confidence_threshold=settings.confidence_threshold,
        output_dir=settings.storage_dir,
    )
