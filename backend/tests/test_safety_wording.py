"""Fails if forbidden clinical wording appears anywhere in the repository."""

from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
# Built from pieces so this file does not contain the phrases itself.
FORBIDDEN = [
    "Cancer" + " detected",
    "Diagnosis:" + " Glioma",
    "Patient is" + " healthy",
]
SKIP_DIRS = {
    ".git",
    "node_modules",
    ".next",
    ".venv",
    "__pycache__",
    ".pytest_cache",
    ".ruff_cache",
}
TEXT_SUFFIXES = {
    ".py",
    ".ts",
    ".tsx",
    ".md",
    ".json",
    ".yml",
    ".yaml",
    ".css",
    ".txt",
    ".toml",
}


def test_no_forbidden_wording():
    hits = []
    for path in REPO_ROOT.rglob("*"):
        if not path.is_file() or path.suffix not in TEXT_SUFFIXES:
            continue
        if SKIP_DIRS & set(path.relative_to(REPO_ROOT).parts):
            continue
        text = path.read_text(errors="ignore").lower()
        hits += [f"{path}: {p}" for p in FORBIDDEN if p.lower() in text]
    assert not hits, hits
