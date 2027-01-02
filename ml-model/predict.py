"""
Prediction module placeholder for SoilSync Phase 2+.

In Phase 1, no fake predictions are generated.
Future phases will load the trained Scikit-learn artifact from `models/`
and return fertilizer recommendation predictions for verified soil parameters.
"""

from typing import Any
from src.model_loader import find_trained_model


def predict_fertilizer(_features: dict[str, Any]) -> dict[str, Any]:
    """Placeholder entry point for future fertilizer prediction."""
    if find_trained_model() is None:
        raise NotImplementedError(
            "ML prediction is not enabled in Phase 1; no trained model is available."
        )
    raise NotImplementedError("ML prediction pipeline is scheduled for Phase 2+.")
