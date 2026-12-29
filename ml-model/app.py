from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.config import ALLOWED_ORIGINS, DEFAULT_ML_PORT
from src.model_loader import find_trained_model
from src.schemas import HealthResponse

app = FastAPI(
    title="SoilSync ML Service",
    description="Machine learning microservice for SoilSync fertilizer recommendations",
    version="0.1.0",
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


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="0.0.0.0", port=DEFAULT_ML_PORT, reload=False)
