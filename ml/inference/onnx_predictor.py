"""ONNX Runtime predictor (CPU). Only used when PREDICTOR_BACKEND=onnx."""

import time
from pathlib import Path

import numpy as np

from ml.inference.types import (
    CLASS_NAMES,
    NO_TUMOR_CLASS,
    ModelNotAvailableError,
    PredictionResult,
)


def _softmax(logits: np.ndarray) -> np.ndarray:
    shifted = logits - logits.max()
    exp = np.exp(shifted)
    return exp / exp.sum()


class OnnxPredictor:
    def __init__(self, model_path: str, model_version: str, confidence_threshold: float) -> None:
        import onnxruntime as ort

        if not Path(model_path).is_file():
            raise ModelNotAvailableError("model file not found")
        self.session = ort.InferenceSession(model_path, providers=["CPUExecutionProvider"])
        self.input_name = self.session.get_inputs()[0].name
        self.model_version = model_version
        self.confidence_threshold = confidence_threshold

    def predict(self, image_bytes: bytes) -> PredictionResult:
        from ml.src.preprocess import preprocess_bytes

        started = time.perf_counter()
        batch = preprocess_bytes(image_bytes)[np.newaxis, ...]
        logits = self.session.run(None, {self.input_name: batch})[0][0]
        probs = _softmax(logits)
        scores = {name: round(float(p), 4) for name, p in zip(CLASS_NAMES, probs, strict=True)}
        predicted = max(scores, key=lambda name: scores[name])
        return PredictionResult(
            detection=("no_tumor_suspected" if predicted == NO_TUMOR_CLASS else "tumor_suspected"),
            predicted_class=predicted,
            scores=scores,
            is_low_confidence=scores[predicted] < self.confidence_threshold,
            # TODO: Grad-CAM overlay from ml/src/gradcam.py once the model is trained.
            heatmap_path=None,
            model_version=self.model_version,
            inference_ms=int((time.perf_counter() - started) * 1000),
        )
