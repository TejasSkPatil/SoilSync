"""Pydantic request and response schemas for the SoilSync ML service."""

from typing import Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    service: str
    model_available: bool
    model_status: str
    timestamp: str


class ModelInfoResponse(BaseModel):
    service: str
    model_version: Optional[str] = None
    model_available: bool
    model_status: str
    supported_features: list[str]
    supported_crops: list[str]
    limitations: list[str]


class MLPredictionRequest(BaseModel):
    crop_type: str = Field(..., min_length=1)
    nitrogen_kg_ha: Optional[float] = Field(default=None, ge=0)
    phosphorus_kg_ha: Optional[float] = Field(default=None, ge=0)
    potassium_kg_ha: Optional[float] = Field(default=None, ge=0)
    ph: Optional[float] = Field(default=None, ge=0, le=14)
    soil_texture: Optional[str] = None
    soil_moisture: Optional[float] = Field(default=None, ge=0, le=100)


class CandidatePrediction(BaseModel):
    category: str
    score: Optional[float] = None


class MLPredictionResponse(BaseModel):
    model_version: Optional[str] = None
    prediction_status: str
    predicted_category: Optional[str] = None
    candidates: list[CandidatePrediction] = []
    probability_type: str = "none"
    warnings: list[str] = []
