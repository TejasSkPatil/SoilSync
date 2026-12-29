"""
Prediction module placeholder for SoilSync Phase 2+.

In Phase 1, no fake predictions are generated.
Future phases will load the trained Scikit-learn artifact from `models/`
and return fertilizer recommendation predictions for verified soil parameters.
"""

from pathlib import Path
from typing import Any

MODELS_DIR = Path(__file__).resolve().parent / "models"


def predict_fertilizer(_features: dict[str, Any]) -> dict[str, Any]:
    """Placeholder entry point for future fertilizer prediction."""
    raise NotImplementedError(
        "ML prediction is not enabled in Phase 1; no trained model is available."
    )
