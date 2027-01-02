"""Centralized configuration and directory paths for the SoilSync ML service."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATASETS_DIR = BASE_DIR / "datasets"
MODELS_DIR = BASE_DIR / "models"
SUPPORTED_MODEL_EXTENSIONS = (".joblib", ".pkl")

DEFAULT_ML_PORT = int(os.getenv("ML_PORT", "8000"))
ALLOWED_ORIGINS = [
    os.getenv("BACKEND_URL", "http://localhost:5000"),
    os.getenv("CLIENT_URL", "http://localhost:4200"),
]
