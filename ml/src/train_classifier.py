"""Train the 4-class classifier: glioma, meningioma, pituitary, no_tumor.

Two models are trained and compared: a small CNN baseline and MobileNetV2 transfer learning.
Images go through ml/src/preprocess.py, the same code the backend uses at inference time.
The best epoch is chosen on the validation set. The test set is never touched here.
"""

import json
import random
from pathlib import Path

import cv2
import numpy as np
import torch
from sklearn.metrics import f1_score
from torch import nn
from torch.utils.data import DataLoader, Dataset

from ml.src.dataset import CLASS_NAMES, RANDOM_SEED
from ml.src.preprocess import IMAGE_SIZE, preprocess_gray

BATCH_SIZE = 32
EPOCHS = 8
LEARNING_RATE = 1e-3
WEIGHT_DECAY = 1e-4
MAX_ROTATION_DEGREES = 10
NUM_WORKERS = 2
CNN_CHANNELS = (16, 32, 64)
CNN_DROPOUT = 0.3
MODEL_NAMES = ("baseline_cnn", "mobilenet_v2")


def set_seed(seed: int = RANDOM_SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


class MriDataset(Dataset):
    def __init__(self, items: list[tuple[Path, str]], augment: bool) -> None:
        self.items = items
        self.augment = augment

    def __len__(self) -> int:
        return len(self.items)

    def _augment(self, gray: np.ndarray) -> np.ndarray:
        if random.random() < 0.5:
            gray = cv2.flip(gray, 1)
        angle = random.uniform(-MAX_ROTATION_DEGREES, MAX_ROTATION_DEGREES)
        center = (gray.shape[1] / 2, gray.shape[0] / 2)
        matrix = cv2.getRotationMatrix2D(center, angle, 1.0)
        return cv2.warpAffine(gray, matrix, (gray.shape[1], gray.shape[0]))

    def __getitem__(self, index: int) -> tuple[torch.Tensor, int]:
        path, label = self.items[index]
        gray = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
        if gray is None:
            raise ValueError(f"cannot read image: {path.name}")
        if self.augment:
            gray = self._augment(gray)
        return torch.from_numpy(preprocess_gray(gray)), CLASS_NAMES.index(label)


def build_model(name: str, pretrained: bool = True) -> nn.Module:
    if name == "baseline_cnn":
        return _baseline_cnn()
    if name == "mobilenet_v2":
        from torchvision import models

        weights = models.MobileNet_V2_Weights.DEFAULT if pretrained else None
        model = models.mobilenet_v2(weights=weights)
        model.classifier[1] = nn.Linear(model.last_channel, len(CLASS_NAMES))
        return model
    raise ValueError(f"unknown model: {name}")


def _baseline_cnn() -> nn.Module:
    layers: list[nn.Module] = []
    in_channels = 3
    for out_channels in CNN_CHANNELS:
        layers += [
            nn.Conv2d(in_channels, out_channels, 3, padding=1),
            nn.BatchNorm2d(out_channels),
            nn.ReLU(),
            nn.MaxPool2d(2),
        ]
        in_channels = out_channels
    layers += [
        nn.AdaptiveAvgPool2d(1),
        nn.Flatten(),
        nn.Dropout(CNN_DROPOUT),
        nn.Linear(in_channels, len(CLASS_NAMES)),
    ]
    return nn.Sequential(*layers)


def class_weights(items: list[tuple[Path, str]]) -> torch.Tensor:
    counts = np.array([sum(1 for _, label in items if label == c) for c in CLASS_NAMES])
    return torch.tensor(counts.sum() / (len(CLASS_NAMES) * counts), dtype=torch.float32)


@torch.no_grad()
def predict_labels(model: nn.Module, loader: DataLoader, device: str) -> tuple[list, list]:
    model.eval()
    truth, guess = [], []
    for images, labels in loader:
        logits = model(images.to(device))
        guess += logits.argmax(dim=1).cpu().tolist()
        truth += labels.tolist()
    return truth, guess


def _train_epoch(model, loader, loss_fn, optimizer, device) -> float:
    model.train()
    total = 0.0
    for images, labels in loader:
        optimizer.zero_grad()
        loss = loss_fn(model(images.to(device)), labels.to(device))
        loss.backward()
        optimizer.step()
        total += loss.item() * len(labels)
    return total / len(loader.dataset)


def train(
    splits: dict[str, list[tuple[Path, str]]],
    model_name: str,
    output_dir: Path,
    epochs: int = EPOCHS,
) -> dict[str, float]:
    """Train one model and save the best checkpoint (by validation macro F1)."""
    set_seed()
    device = "cuda" if torch.cuda.is_available() else "cpu"
    train_loader = DataLoader(
        MriDataset(splits["train"], augment=True),
        batch_size=BATCH_SIZE,
        shuffle=True,
        num_workers=NUM_WORKERS,
    )
    val_loader = DataLoader(
        MriDataset(splits["validation"], augment=False),
        batch_size=BATCH_SIZE,
        num_workers=NUM_WORKERS,
    )
    model = build_model(model_name).to(device)
    loss_fn = nn.CrossEntropyLoss(weight=class_weights(splits["train"]).to(device))
    optimizer = torch.optim.AdamW(model.parameters(), lr=LEARNING_RATE, weight_decay=WEIGHT_DECAY)

    output_dir.mkdir(parents=True, exist_ok=True)
    best_f1, history = -1.0, []
    for epoch in range(1, epochs + 1):
        loss = _train_epoch(model, train_loader, loss_fn, optimizer, device)
        truth, guess = predict_labels(model, val_loader, device)
        val_f1 = float(f1_score(truth, guess, average="macro"))
        history.append({"epoch": epoch, "train_loss": loss, "val_macro_f1": val_f1})
        if val_f1 > best_f1:
            best_f1 = val_f1
            torch.save(model.state_dict(), output_dir / f"{model_name}.pt")
    (output_dir / f"{model_name}_history.json").write_text(json.dumps(history, indent=2))
    return {"best_val_macro_f1": best_f1, "image_size": IMAGE_SIZE}
