"""Convert one demo MRI image and copy it to every demo scan.

Usage: python -m scripts.attach_demo_images
"""

import sys
from pathlib import Path

from PIL import Image
from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import get_session_factory
from app.models import Scan

SOURCE = Path(__file__).parent / "demo_mri.webp"


def main() -> int:
    if not SOURCE.exists():
        sys.stderr.write(f"Missing {SOURCE}\n")
        return 1
    root = Path(get_settings().storage_dir)
    count = 0
    with Image.open(SOURCE) as image:
        image = image.convert("RGB")
        with get_session_factory()() as db:
            for scan in db.scalars(select(Scan).where(Scan.file_path.like("uploads/demo-%"))):
                target = root / scan.file_path
                target.parent.mkdir(parents=True, exist_ok=True)
                image.save(target, format="JPEG", quality=92)
                count += 1
    sys.stdout.write(f"Attached image to {count} scans.\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
