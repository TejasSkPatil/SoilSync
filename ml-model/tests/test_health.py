from fastapi.testclient import TestClient
from app import app

client = TestClient(app)


def test_health_endpoint_returns_ok_and_model_status():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "soilsync-ml"
    assert data["model_available"] is False
    assert data["model_status"] == "not_trained"
    assert "timestamp" in data
