"""Evaluation on the locked test set. Run it once, at the end.

Writes per-class precision/recall/F1, confusion matrix and ROC-AUC to ml/reports/.
Copy the numbers into docs/evaluation-report.md. Never promise a number that is not a
held-out test result.
"""

import json
from pathlib import Path

import numpy as np
import torch
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    roc_auc_score,
)
from torch.utils.data import DataLoader

from ml.src.dataset import CLASS_NAMES
from ml.src.train_classifier import BATCH_SIZE, MriDataset, build_model


@torch.no_grad()
def _collect_scores(model: torch.nn.Module, loader: DataLoader, device: str):
    model.eval()
    truth, scores = [], []
    for images, labels in loader:
        scores.append(torch.softmax(model(images.to(device)), dim=1).cpu().numpy())
        truth += labels.tolist()
    return np.array(truth), np.concatenate(scores)


def _save_confusion_matrix_png(matrix: np.ndarray, path: Path) -> None:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    fig, ax = plt.subplots(figsize=(5, 5))
    ax.imshow(matrix, cmap="Blues")
    ax.set_xticks(range(len(CLASS_NAMES)), CLASS_NAMES, rotation=45, ha="right")
    ax.set_yticks(range(len(CLASS_NAMES)), CLASS_NAMES)
    ax.set_xlabel("Predicted")
    ax.set_ylabel("True")
    for (row, col), value in np.ndenumerate(matrix):
        ax.text(col, row, str(value), ha="center", va="center")
    fig.tight_layout()
    fig.savefig(path, dpi=150)
    plt.close(fig)


def evaluate(
    checkpoint_path: Path,
    model_name: str,
    test_items: list[tuple[Path, str]],
    report_dir: Path,
) -> dict:
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = build_model(model_name, pretrained=False).to(device)
    model.load_state_dict(torch.load(checkpoint_path, map_location=device))
    loader = DataLoader(MriDataset(test_items, augment=False), batch_size=BATCH_SIZE)
    truth, scores = _collect_scores(model, loader, device)
    guess = scores.argmax(axis=1)

    report = classification_report(
        truth, guess, labels=range(len(CLASS_NAMES)), target_names=CLASS_NAMES,
        output_dict=True, zero_division=0,
    )  # fmt: skip
    matrix = confusion_matrix(truth, guess, labels=range(len(CLASS_NAMES)))
    result = {
        "model": model_name,
        "test_images": len(truth),
        "per_class": {name: report[name] for name in CLASS_NAMES},
        "accuracy": report["accuracy"],
        "macro_f1": report["macro avg"]["f1-score"],
        "roc_auc_ovr": float(roc_auc_score(truth, scores, multi_class="ovr")),
        "confusion_matrix": matrix.tolist(),
        "class_order": list(CLASS_NAMES),
    }
    report_dir.mkdir(parents=True, exist_ok=True)
    (report_dir / f"{model_name}_test_metrics.json").write_text(json.dumps(result, indent=2))
    _save_confusion_matrix_png(matrix, report_dir / f"{model_name}_confusion_matrix.png")
    return result
