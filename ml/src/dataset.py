"""Dataset loading, duplicate removal and splitting.

Rules: remove duplicates by file hash BEFORE splitting, fixed seed, lock the test set.
Known limitation: the public datasets have no patient id, so patient-level splits are
impossible and leakage may remain. Say so in docs/evaluation-report.md.
"""

from pathlib import Path

RANDOM_SEED = 42
TRAIN_FRACTION = 0.70
VALIDATION_FRACTION = 0.15


def compute_file_hash(path: Path) -> str:
    """TODO: SHA-256 of the file bytes."""
    raise NotImplementedError


def remove_duplicates(paths: list[Path]) -> list[Path]:
    """TODO: keep one file per hash. Must run before split_dataset."""
    raise NotImplementedError


def split_dataset(paths: list[Path], labels: list[str]) -> dict[str, list[Path]]:
    """TODO: stratified split using RANDOM_SEED. Save the test list to disk."""
    raise NotImplementedError
