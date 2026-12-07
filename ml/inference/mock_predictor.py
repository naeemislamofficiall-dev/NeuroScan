"""Fake predictor so the whole flow works before a real model exists.

The result is derived from the image bytes, so the same image always gives the same answer.
"""

import hashlib
import io
import time
import uuid
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

from ml.inference.types import CLASS_NAMES, NO_TUMOR_CLASS, PredictionResult

HEATMAP_SIZE = 224
HEATMAP_ALPHA = 0.45
SCORE_FLOOR = 0.05
BYTE_MAX = 255.0
BLUR_RADIUS = 12


class MockPredictor:
    def __init__(self, model_version: str, confidence_threshold: float, output_dir: str) -> None:
        self.model_version = model_version
        self.confidence_threshold = confidence_threshold
        self.output_dir = Path(output_dir)

    def predict(self, image_bytes: bytes) -> PredictionResult:
        started = time.perf_counter()
        digest = hashlib.sha256(image_bytes).digest()
        scores = self._scores(digest)
        predicted = max(scores, key=lambda name: scores[name])
        heatmap = self._write_heatmap(image_bytes, digest)
        return PredictionResult(
            detection=("no_tumor_suspected" if predicted == NO_TUMOR_CLASS else "tumor_suspected"),
            predicted_class=predicted,
            scores=scores,
            is_low_confidence=scores[predicted] < self.confidence_threshold,
            heatmap_path=heatmap,
            model_version=self.model_version,
            inference_ms=int((time.perf_counter() - started) * 1000),
        )

    @staticmethod
    def _scores(digest: bytes) -> dict[str, float]:
        raw = np.array([digest[i] + SCORE_FLOOR * BYTE_MAX for i in range(len(CLASS_NAMES))])
        raw[digest[-1] % len(CLASS_NAMES)] += BYTE_MAX * 2
        normalized = raw / raw.sum()
        return {name: round(float(v), 4) for name, v in zip(CLASS_NAMES, normalized, strict=True)}

    def _write_heatmap(self, image_bytes: bytes, digest: bytes) -> str:
        base = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        base = base.resize((HEATMAP_SIZE, HEATMAP_SIZE))
        blob = Image.new("L", base.size, 0)
        cx = HEATMAP_SIZE // 4 + digest[5] % (HEATMAP_SIZE // 2)
        cy = HEATMAP_SIZE // 4 + digest[6] % (HEATMAP_SIZE // 2)
        radius = HEATMAP_SIZE // 8
        pixels = blob.load()
        for x in range(max(0, cx - radius), min(HEATMAP_SIZE, cx + radius)):
            for y in range(max(0, cy - radius), min(HEATMAP_SIZE, cy + radius)):
                pixels[x, y] = int(BYTE_MAX)
        blob = blob.filter(ImageFilter.GaussianBlur(BLUR_RADIUS))
        red = Image.new("RGB", base.size, (255, 40, 40))
        overlay = Image.composite(Image.blend(base, red, HEATMAP_ALPHA), base, blob)
        relative = Path("overlays") / f"{uuid.uuid4().hex}.png"
        target = self.output_dir / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        overlay.save(target, format="PNG")
        return relative.as_posix()
