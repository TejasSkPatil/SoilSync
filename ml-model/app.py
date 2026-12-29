from datetime import datetime, timezone
from pathlib import Path
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

MODELS_DIR = Path(__file__).resolve().parent / "models"
SUPPORTED_MODEL_EXTENSIONS = (".joblib", ".pkl")


def find_trained_model() -> Path | None:
    """Return the first trained model artifact if present, else None."""
    if not MODELS_DIR.exists():
        return None
    for ext in SUPPORTED_MODEL_EXTENSIONS:
        matches = sorted(MODELS_DIR.glob(f"*{ext}"))
        if matches:
            return matches[0]
    return None


app = FastAPI(
    title="SoilSync ML Service",
    description="Machine learning microservice for SoilSync fertilizer recommendations",
    version="0.1.0",
)

allowed_origin = os.getenv("BACKEND_URL", "http://localhost:5000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[allowed_origin, "http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    """Return ML service health and whether a trained model artifact is available."""
    model_path = find_trained_model()
    model_available = model_path is not None
    return {
        "status": "ok",
        "service": "soilsync-ml",
        "model_available": model_available,
        "model_status": "loaded" if model_available else "not_trained",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("ML_PORT", "8000"))
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=False)
