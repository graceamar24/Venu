"""Shared test fixtures."""

import pytest

from app import create_app
from app.extensions import db


@pytest.fixture
def app(monkeypatch):
    """Create an app wired to a throwaway in-memory database and fake API keys."""
    monkeypatch.setenv("TICKETMASTER_API_KEY", "test-key")
    monkeypatch.setenv("SETLISTFM_API_KEY", "test-key")
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
            "SECRET_KEY": "test-secret-key",
        }
    )
    yield app
    with app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """A Flask test client for calling routes without running a server."""
    return app.test_client()


class FakeResponse:
    """Minimal stand-in for requests.Response."""

    def __init__(self, payload, status_code=200):
        self._payload = payload
        self.status_code = status_code
        self.ok = status_code < 400

    def json(self):
        return self._payload
