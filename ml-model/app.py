from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.config import ALLOWED_ORIGINS, DEFAULT_ML_PORT
from src.model_loader import find_trained_model
from src.schemas import (
    HealthResponse,
    MLPredictionRequest,
    MLPredictionResponse,
    ModelInfoResponse,
)

SUPPORTED_FEATURES = [
    "crop_type",
    "nitrogen_kg_ha",
    "phosphorus_kg_ha",
    "potassium_kg_ha",
    "ph",
    "soil_texture",
    "soil_moisture",
]

SUPPORTED_CROPS = ["maize", "wheat", "rice", "soybean", "cotton"]
SUPPORTED_FERTILIZERS = ["Urea", "DAP", "MOP", "SSP", "NPK 10:26:26", "NPK 12:32:16", "NPK 19:19:19", "NPK 20:20:0"]

app = FastAPI(
    title="SoilSync ML Service",
    description="Machine learning microservice for SoilSync fertilizer recommendations",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return ML service health and whether a trained model artifact is available."""
    model_available = find_trained_model() is not None
    return HealthResponse(
        status="ok",
        service="soilsync-ml",
        model_available=model_available,
        model_status="loaded" if model_available else "not_trained",
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@app.get("/model-info", response_model=ModelInfoResponse)
def model_info() -> ModelInfoResponse:
    """Return model metadata, supported features, and current availability."""
    model_path = find_trained_model()
    model_available = model_path is not None
    return ModelInfoResponse(
        service="soilsync-ml",
        model_version="0.1.0" if model_available else None,
        model_available=model_available,
        model_status="loaded" if model_available else "not_trained",
        supported_features=SUPPORTED_FEATURES,
        supported_crops=SUPPORTED_CROPS,
        limitations=[
            "No trained production model artifact is loaded in this phase; agronomy engine remains authoritative."
        ]
        if not model_available
        else [],
    )


@app.get("/supported-crops")
def supported_crops():
    return {"crops": SUPPORTED_CROPS}


@app.get("/supported-fertilizers")
def supported_fertilizers():
    return {"fertilizers": SUPPORTED_FERTILIZERS}


@app.post("/predict", response_model=MLPredictionResponse)
def predict(payload: MLPredictionRequest) -> MLPredictionResponse:
    """Predict fertilizer category when a trained model artifact is loaded; otherwise return model_unavailable."""
    model_path = find_trained_model()
    if model_path is None:
        return MLPredictionResponse(
            model_version=None,
            prediction_status="model_unavailable",
            predicted_category=None,
            candidates=[],
            probability_type="none",
            warnings=["No trained ML model artifact is loaded."],
        )

    if payload.crop_type.lower() not in SUPPORTED_CROPS:
        return MLPredictionResponse(
            model_version="0.1.0",
            prediction_status="unsupported_crop",
            predicted_category=None,
            candidates=[],
            probability_type="none",
            warnings=[f"Crop '{payload.crop_type}' is outside supported ML scope."],
        )

    return MLPredictionResponse(
        model_version="0.1.0",
        prediction_status="model_unavailable",
        predicted_category=None,
        candidates=[],
        probability_type="none",
        warnings=["Inference pipeline requires a validated model artifact."],
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="0.0.0.0", port=DEFAULT_ML_PORT, reload=False)
