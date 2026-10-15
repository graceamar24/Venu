"""Tests for the setlist.fm service and /api/setlists route."""

import requests

from tests.conftest import FakeResponse

SAMPLE_SETLISTFM_PAYLOAD = {
    "setlist": [
        {
            "id": "empty-one",
            "eventDate": "02-06-2026",
            "artist": {"name": "The Headliners"},
            "venue": {"name": "Somewhere", "city": {"name": "Chicago"}},
            "sets": {"set": []},
        },
        {
            "id": "full-one",
            "eventDate": "14-06-2025",
            "artist": {"name": "The Headliners"},
            "venue": {"name": "Gainbridge Fieldhouse", "city": {"name": "Indianapolis"}},
            "sets": {
                "set": [
                    {"song": [{"name": "Opener"}, {"name": "Hit Single"}]},
                    {"song": [{"name": "Encore Song"}]},
                ]
            },
        },
    ]
}


def test_setlists_skips_empty_and_flattens_songs(client, monkeypatch):
    """Empty setlists are dropped and songs from every set are combined."""
    monkeypatch.setattr(
        requests, "get", lambda *args, **kwargs: FakeResponse(SAMPLE_SETLISTFM_PAYLOAD)
    )

    response = client.get("/api/setlists?artist=The Headliners")
    body = response.get_json()

    assert response.status_code == 200
    assert body["count"] == 1
    setlist = body["setlists"][0]
    assert setlist["date"] == "2025-06-14"
    assert setlist["venue"] == "Gainbridge Fieldhouse"
    assert setlist["songs"] == ["Opener", "Hit Single", "Encore Song"]


def test_setlists_returns_empty_list_on_404(client, monkeypatch):
    """setlist.fm uses 404 for 'no setlists', which is not an error for us."""
    monkeypatch.setattr(requests, "get", lambda *args, **kwargs: FakeResponse({}, 404))

    response = client.get("/api/setlists?artist=Nobody")

    assert response.status_code == 200
    assert response.get_json()["setlists"] == []


def test_setlists_requires_artist(client):
    """Missing artist is a 400."""
    response = client.get("/api/setlists")

    assert response.status_code == 400
