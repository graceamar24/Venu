"""Smoke test for the health-check route."""


def test_hello_returns_message(client):
    """The /api/hello route should respond with a 200 and a message."""
    response = client.get("/api/hello")

    assert response.status_code == 200
    assert response.get_json()["message"] == "Concert app backend is running"
