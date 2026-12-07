"""Export the trained model to ONNX and check it against PyTorch.

The ONNX model takes float32 (N, 3, 224, 224), already preprocessed by ml/src/preprocess.py,
and returns raw logits for CLASS_NAMES in order. The backend applies softmax.
Never load unknown .pkl files; only use ONNX files you exported yourself.
"""

import hashlib
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch

from ml.src.dataset import CLASS_NAMES
from ml.src.preprocess import CHANNELS, IMAGE_SIZE
from ml.src.train_classifier import build_model

OPSET_VERSION = 17
MAX_ABS_DIFF = 1e-3


def export_onnx(checkpoint_path: Path, model_name: str, output_path: Path) -> dict:
    model = build_model(model_name, pretrained=False)
    model.load_state_dict(torch.load(checkpoint_path, map_location="cpu"))
    model.eval()
    sample = torch.randn(2, CHANNELS, IMAGE_SIZE, IMAGE_SIZE)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    options = {
        "input_names": ["image"],
        "output_names": ["logits"],
        "dynamic_axes": {"image": {0: "batch"}, "logits": {0: "batch"}},
        "opset_version": OPSET_VERSION,
    }
    try:
        # The classic exporter is the most stable one. Older torch has no dynamo flag.
        torch.onnx.export(model, sample, str(output_path), dynamo=False, **options)
    except TypeError:
        torch.onnx.export(model, sample, str(output_path), **options)
    with torch.no_grad():
        expected = model(sample).numpy()
    session = ort.InferenceSession(str(output_path), providers=["CPUExecutionProvider"])
    actual = session.run(None, {"image": sample.numpy()})[0]
    diff = float(np.abs(expected - actual).max())
    if diff > MAX_ABS_DIFF:
        raise RuntimeError(f"ONNX output differs from PyTorch by {diff}")
    info = {
        "file": output_path.name,
        "sha256": hashlib.sha256(output_path.read_bytes()).hexdigest(),
        "architecture": model_name,
        "classes": list(CLASS_NAMES),
        "max_abs_diff_vs_torch": diff,
    }
    output_path.with_suffix(".json").write_text(json.dumps(info, indent=2))
    return info
