from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_root():
    assert client.get("/").status_code == 200


def test_infrastructure():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["database"] == "up"
    assert response.json()["redis"] == "up"
