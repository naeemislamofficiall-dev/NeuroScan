"""One command for the whole training run (used by the Colab notebook).

    python -m ml.src.run_pipeline --data /content/dataset --out /content/out

Steps: dedupe + split, train baseline and MobileNetV2, evaluate both ONCE on the locked
test set, export the better model (by validation macro F1) to classifier_v1.onnx.
"""

import argparse
import json
from pathlib import Path

from ml.src.dataset import load_splits, prepare_splits
from ml.src.evaluate import evaluate
from ml.src.export_onnx import export_onnx
from ml.src.train_classifier import EPOCHS, MODEL_NAMES, train

ONNX_NAME = "classifier_v1.onnx"


def run(data_root: Path, out_dir: Path, epochs: int) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    split_file = out_dir / "splits.json"
    counts = prepare_splits(data_root, split_file)
    splits = load_splits(split_file, data_root)

    trained = {name: train(splits, name, out_dir, epochs) for name in MODEL_NAMES}
    best = max(trained, key=lambda name: trained[name]["best_val_macro_f1"])

    metrics = {
        name: evaluate(out_dir / f"{name}.pt", name, splits["test"], out_dir / "reports")
        for name in MODEL_NAMES
    }
    onnx_info = export_onnx(out_dir / f"{best}.pt", best, out_dir / ONNX_NAME)
    summary = {"data": counts, "validation": trained, "test": metrics, "exported": onnx_info}
    (out_dir / "summary.json").write_text(json.dumps(summary, indent=2))
    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--epochs", type=int, default=EPOCHS)
    args = parser.parse_args()
    run(args.data, args.out, args.epochs)
