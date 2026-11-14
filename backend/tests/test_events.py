"""Tests for the Ticketmaster service and /api/events route."""

import requests

from tests.conftest import FakeResponse

SAMPLE_TICKETMASTER_PAYLOAD = {
    "_embedded": {
        "events": [
            {
                "id": "tm-1",
                "name": "Big Show",
                "url": "https://example.com/big-show",
                "images": [{"url": "https://example.com/img.jpg"}],
                "dates": {"start": {"localDate": "2026-11-20", "localTime": "19:30:00"}},
                "_embedded": {
                    "venues": [
                        {
                            "id": "v-1",
                            "name": "Gainbridge Fieldhouse",
                            "address": {"line1": "125 S Pennsylvania St"},
                            "city": {"name": "Indianapolis"},
                            "state": {"stateCode": "IN"},
                            "location": {"latitude": "39.76", "longitude": "-86.15"},
                        }
                    ],
                    "attractions": [{"id": "a-1", "name": "The Headliners"}],
                },
            }
        ]
    }
}


def test_events_returns_normalized_results(client, monkeypatch):
    """A good Ticketmaster response becomes clean event JSON."""
    monkeypatch.setattr(
        requests, "get", lambda *args, **kwargs: FakeResponse(SAMPLE_TICKETMASTER_PAYLOAD)
    )

    response = client.get("/api/events?city=Indianapolis")
    body = response.get_json()

    assert response.status_code == 200
    assert body["count"] == 1
    event = body["events"][0]
    assert event["name"] == "Big Show"
    assert event["date"] == "2026-11-20"
    assert event["venue"]["name"] == "Gainbridge Fieldhouse"
    assert event["venue"]["state"] == "IN"
    assert event["artists"] == [{"id": "a-1", "name": "The Headliners"}]


def test_events_handles_no_results(client, monkeypatch):
    """Ticketmaster omits _embedded when nothing matches, so we return an empty list."""
    monkeypatch.setattr(requests, "get", lambda *args, **kwargs: FakeResponse({"page": {}}))

    response = client.get("/api/events?city=Nowhereville")

    assert response.status_code == 200
    assert response.get_json()["events"] == []


def test_events_requires_city_or_artist(client):
    """Missing both city and artist is a 400, not a crash."""
    response = client.get("/api/events")

    assert response.status_code == 400


def test_events_allows_artist_without_city(client, monkeypatch):
    """An artist-only search is valid now that city is optional."""
    monkeypatch.setattr(
        requests, "get", lambda *args, **kwargs: FakeResponse(SAMPLE_TICKETMASTER_PAYLOAD)
    )

    response = client.get("/api/events?q=The Headliners")

    assert response.status_code == 200
    assert response.get_json()["count"] == 1


def test_events_reports_missing_api_key(client, monkeypatch):
    """A missing key gives a clear JSON error."""
    monkeypatch.delenv("TICKETMASTER_API_KEY")

    response = client.get("/api/events?city=Indianapolis")

    assert response.status_code == 500
    assert "TICKETMASTER_API_KEY" in response.get_json()["error"]


def test_events_maps_rate_limit(client, monkeypatch):
    """A 429 from Ticketmaster becomes a 503 for our frontend."""
    monkeypatch.setattr(requests, "get", lambda *args, **kwargs: FakeResponse({}, 429))

    response = client.get("/api/events?city=Indianapolis")

    assert response.status_code == 503
