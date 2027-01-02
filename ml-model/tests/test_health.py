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


def test_model_info_and_metadata_endpoints():
    info = client.get("/model-info")
    assert info.status_code == 200
    assert info.json()["model_available"] is False
    assert "nitrogen_kg_ha" in info.json()["supported_features"]

    crops = client.get("/supported-crops")
    assert crops.status_code == 200
    assert "maize" in crops.json()["crops"]

    ferts = client.get("/supported-fertilizers")
    assert ferts.status_code == 200
    assert "DAP" in ferts.json()["fertilizers"]


def test_predict_returns_model_unavailable_without_fabricating_predictions():
    response = client.post(
        "/predict",
        json={
            "crop_type": "maize",
            "nitrogen_kg_ha": 195,
            "phosphorus_kg_ha": 18,
            "potassium_kg_ha": 210,
            "ph": 6.8,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["prediction_status"] == "model_unavailable"
    assert data["predicted_category"] is None
    assert data["candidates"] == []
