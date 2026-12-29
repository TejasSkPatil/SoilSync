"""Reusable model discovery and loading helpers."""

from pathlib import Path
from src.config import MODELS_DIR, SUPPORTED_MODEL_EXTENSIONS


def find_trained_model(models_dir: Path = MODELS_DIR) -> Path | None:
    """Return the first trained model artifact if present, else None."""
    if not models_dir.exists():
        return None
    for ext in SUPPORTED_MODEL_EXTENSIONS:
        matches = sorted(models_dir.glob(f"*{ext}"))
        if matches:
            return matches[0]
    return None
