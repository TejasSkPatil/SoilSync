"""
Training pipeline placeholder for SoilSync Phase 2+.

In Phase 1, no model is trained and no synthetic production dataset is created.
Future phases will load verified agricultural soil datasets from `datasets/`,
train Scikit-learn models, evaluate metrics, and persist artifacts into `models/`.
"""

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATASETS_DIR = BASE_DIR / "datasets"
MODELS_DIR = BASE_DIR / "models"


def train_model() -> None:
    """Placeholder entry point for future model training."""
    raise NotImplementedError(
        "Model training is scheduled for Phase 2 after dataset curation."
    )


if __name__ == "__main__":
    print("SoilSync ML training pipeline is initialized for future phases.")
