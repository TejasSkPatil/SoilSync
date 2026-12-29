"""Pydantic response schemas for the SoilSync ML service."""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str
    model_available: bool
    model_status: str
    timestamp: str
