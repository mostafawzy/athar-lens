from fastapi.testclient import TestClient

from backend.app.core.config import Settings
from backend.app.main import create_app


def test_health():
    with TestClient(create_app()) as client:
        response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_app_title():
    assert create_app(Settings(app_name="Test")).title == "Test"


def test_environment(monkeypatch):
    monkeypatch.setenv("ATHAR_APP_NAME", "Configured")
    assert create_app().title == "Configured"
