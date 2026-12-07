"""Production inference code. The backend imports only this package."""

from typing import Protocol

from ml.inference.types import ModelNotAvailableError, PredictionResult


class Predictor(Protocol):
    def predict(self, image_bytes: bytes) -> PredictionResult: ...


def get_predictor(
    backend: str,
    model_path: str,
    model_version: str,
    confidence_threshold: float,
    output_dir: str,
) -> Predictor:
    """Pick the predictor. backend is "mock" or "onnx" (from PREDICTOR_BACKEND)."""
    if backend == "onnx":
        from ml.inference.onnx_predictor import OnnxPredictor

        return OnnxPredictor(model_path, model_version, confidence_threshold)
    from ml.inference.mock_predictor import MockPredictor

    return MockPredictor(model_version, confidence_threshold, output_dir)


__all__ = ["ModelNotAvailableError", "PredictionResult", "Predictor", "get_predictor"]
