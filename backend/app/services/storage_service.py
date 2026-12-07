"""Private file storage. Names are random UUIDs, nothing is served as a public URL."""

import uuid
from pathlib import Path

from app.core.config import get_settings
from app.core.errors import ApiError

ALLOWED_KINDS = ("uploads", "overlays", "masks", "reports")


def _root() -> Path:
    return Path(get_settings().storage_dir).resolve()


def save_bytes(kind: str, data: bytes, extension: str) -> str:
    """Write data under storage/<kind>/<uuid><ext>. Returns the relative path to store in the DB."""
    if kind not in ALLOWED_KINDS:
        raise ValueError("unknown storage kind")
    ext = extension.lower().lstrip(".")
    relative = Path(kind) / f"{uuid.uuid4().hex}.{ext}"
    target = _root() / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return relative.as_posix()


def resolve(relative_path: str) -> Path:
    """Map a stored path to a file on disk, refusing anything outside the storage root."""
    root = _root()
    target = (root / relative_path).resolve()
    if not target.is_relative_to(root) or not target.is_file():
        raise ApiError(404, "file_not_found")
    return target
