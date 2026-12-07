"""Result shape returned by every predictor."""

from dataclasses import dataclass

CLASS_NAMES = ("glioma", "meningioma", "pituitary", "no_tumor")
NO_TUMOR_CLASS = "no_tumor"


@dataclass(frozen=True)
class PredictionResult:
    detection: str  # "tumor_suspected" or "no_tumor_suspected"
    predicted_class: str  # one of CLASS_NAMES
    scores: dict[str, float]  # model scores per class, not calibrated probabilities
    is_low_confidence: bool
    heatmap_path: str | None  # relative to output_dir, None when no heatmap exists
    model_version: str
    inference_ms: int


class ModelNotAvailableError(RuntimeError):
    """The ONNX file is missing or cannot be loaded."""
