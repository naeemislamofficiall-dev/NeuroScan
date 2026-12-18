import re

import pytest

from app.core.errors import ApiError
from app.services import storage_service


def test_saved_files_get_random_uuid_names(storage_dir):
    first = storage_service.save_bytes("uploads", b"data", "PNG")
    second = storage_service.save_bytes("uploads", b"data", "png")
    assert first != second
    assert re.fullmatch(r"uploads/[0-9a-f]{32}\.png", first)
    assert storage_service.resolve(first).read_bytes() == b"data"


def test_path_traversal_is_refused(storage_dir):
    (storage_dir.parent / "secret.txt").write_text("secret")
    with pytest.raises(ApiError):
        storage_service.resolve("../secret.txt")


def test_unknown_kind_is_refused():
    with pytest.raises(ValueError):
        storage_service.save_bytes("public", b"x", "png")
