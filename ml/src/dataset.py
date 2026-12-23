"""Dataset loading, duplicate removal and splitting.

Rules: remove duplicates by file hash BEFORE splitting, fixed seed, lock the test set.
Known limitation: the public datasets have no patient id, so patient-level splits are
impossible and leakage may remain. Say so in docs/evaluation-report.md.

Expected folder layout (Kaggle "Brain Tumor MRI Dataset"): any depth of
<root>/**/<class_folder>/<image>, where class_folder is one of FOLDER_TO_CLASS.
"""

import hashlib
import json
import random
from collections import defaultdict
from pathlib import Path

RANDOM_SEED = 42
TRAIN_FRACTION = 0.70
VALIDATION_FRACTION = 0.15
HASH_CHUNK_BYTES = 1024 * 1024
IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png"}
CLASS_NAMES = ("glioma", "meningioma", "pituitary", "no_tumor")
FOLDER_TO_CLASS = {
    "glioma": "glioma",
    "meningioma": "meningioma",
    "pituitary": "pituitary",
    "notumor": "no_tumor",
    "no_tumor": "no_tumor",
}


def compute_file_hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        while chunk := handle.read(HASH_CHUNK_BYTES):
            digest.update(chunk)
    return digest.hexdigest()


def find_images(root: Path) -> list[tuple[Path, str]]:
    """Return (path, class_name) for every image inside a known class folder."""
    found = []
    for path in sorted(root.rglob("*")):
        label = FOLDER_TO_CLASS.get(path.parent.name.lower())
        if path.suffix.lower() in IMAGE_SUFFIXES and label:
            found.append((path, label))
    return found


def remove_duplicates(items: list[tuple[Path, str]]) -> tuple[list[tuple[Path, str]], int]:
    """Keep one file per hash. Must run before split_dataset. Returns (kept, removed_count)."""
    seen: set[str] = set()
    kept = []
    for path, label in items:
        digest = compute_file_hash(path)
        if digest in seen:
            continue
        seen.add(digest)
        kept.append((path, label))
    return kept, len(items) - len(kept)


def split_dataset(
    items: list[tuple[Path, str]], seed: int = RANDOM_SEED
) -> dict[str, list[tuple[Path, str]]]:
    """Stratified train/validation/test split with a fixed seed."""
    by_class: dict[str, list[tuple[Path, str]]] = defaultdict(list)
    for item in items:
        by_class[item[1]].append(item)
    rng = random.Random(seed)
    splits: dict[str, list[tuple[Path, str]]] = {"train": [], "validation": [], "test": []}
    for label in sorted(by_class):
        group = sorted(by_class[label], key=lambda item: str(item[0]))
        rng.shuffle(group)
        n_train = int(len(group) * TRAIN_FRACTION)
        n_val = int(len(group) * VALIDATION_FRACTION)
        splits["train"] += group[:n_train]
        splits["validation"] += group[n_train : n_train + n_val]
        splits["test"] += group[n_train + n_val :]
    return splits


def save_splits(splits: dict[str, list[tuple[Path, str]]], root: Path, out_file: Path) -> None:
    """Store paths relative to root so the locked test list works on any machine."""
    payload = {
        name: [[str(path.relative_to(root)), label] for path, label in items]
        for name, items in splits.items()
    }
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_text(json.dumps(payload, indent=2))


def load_splits(split_file: Path, root: Path) -> dict[str, list[tuple[Path, str]]]:
    raw = json.loads(split_file.read_text())
    return {name: [(root / rel, label) for rel, label in items] for name, items in raw.items()}


def prepare_splits(root: Path, split_file: Path) -> dict[str, int]:
    """Find, deduplicate, split and save. Returns counts for the evaluation report."""
    items = find_images(root)
    if not items:
        raise FileNotFoundError("no images found in class folders under the dataset root")
    unique, removed = remove_duplicates(items)
    splits = split_dataset(unique)
    save_splits(splits, root, split_file)
    return {
        "found": len(items),
        "duplicates_removed": removed,
        **{name: len(values) for name, values in splits.items()},
    }
