"""Smoke test for the health-check route."""

from app import create_app


def test_hello_returns_message():
    """The /api/hello route should respond with a 200 and a message."""
    client = create_app().test_client()

    response = client.get("/api/hello")

    assert response.status_code == 200
    assert response.get_json()["message"] == "Concert app backend is running"
