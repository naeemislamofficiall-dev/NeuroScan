"""End-to-end smoke test on synthetic images. Skipped when torch is not installed.

Run from the repository root:  PYTHONPATH=. pytest ml/tests
"""

from pathlib import Path

import cv2
import numpy as np
import pytest

pytest.importorskip("torch")
pytest.importorskip("sklearn")

from ml.inference.onnx_predictor import OnnxPredictor  # noqa: E402
from ml.src import train_classifier  # noqa: E402
from ml.src.dataset import find_images, prepare_splits  # noqa: E402
from ml.src.run_pipeline import ONNX_NAME, run  # noqa: E402

FOLDERS = ("glioma", "meningioma", "pituitary", "notumor")
IMAGES_PER_CLASS = 30
SIZE = 128


def _make_dataset(root: Path) -> None:
    rng = np.random.default_rng(0)
    for index, folder in enumerate(FOLDERS):
        (root / "Training" / folder).mkdir(parents=True)
        for number in range(IMAGES_PER_CLASS):
            image = rng.integers(0, 60, (SIZE, SIZE), dtype=np.uint8)
            cv2.circle(image, (30 + index * 20, 64), 15, 200, -1)
            cv2.imwrite(str(root / "Training" / folder / f"{number}.png"), image)
    duplicate = root / "Training" / "glioma" / "copy.png"
    duplicate.write_bytes((root / "Training" / "glioma" / "0.png").read_bytes())


def test_duplicates_are_removed_before_split(tmp_path: Path):
    _make_dataset(tmp_path / "data")
    counts = prepare_splits(tmp_path / "data", tmp_path / "splits.json")
    assert counts["found"] == len(FOLDERS) * IMAGES_PER_CLASS + 1
    assert counts["duplicates_removed"] == 1
    assert counts["train"] + counts["validation"] + counts["test"] == counts["found"] - 1
    assert len(find_images(tmp_path / "data")) == counts["found"]


def test_full_pipeline_exports_onnx_the_backend_can_use(tmp_path: Path, monkeypatch):
    _make_dataset(tmp_path / "data")
    original = train_classifier.build_model
    monkeypatch.setattr(
        train_classifier, "build_model", lambda name, pretrained=False: original(name, False)
    )
    summary = run(tmp_path / "data", tmp_path / "out", epochs=1)
    assert summary["test"]["baseline_cnn"]["test_images"] > 0
    assert (tmp_path / "out" / ONNX_NAME).is_file()
    assert (tmp_path / "out" / "reports" / "baseline_cnn_confusion_matrix.png").is_file()

    predictor = OnnxPredictor(str(tmp_path / "out" / ONNX_NAME), "smoke", 0.70)
    ok, buffer = cv2.imencode(".png", np.full((SIZE, SIZE), 100, dtype=np.uint8))
    result = predictor.predict(buffer.tobytes())
    assert ok and set(result.scores) == {"glioma", "meningioma", "pituitary", "no_tumor"}
    assert abs(sum(result.scores.values()) - 1.0) < 0.01
