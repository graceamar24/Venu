"""Client for the Ticketmaster Discovery API.

Routes call search_events(); everything about Ticketmaster's JSON shape
stays in this file so the rest of the app only sees clean dictionaries.
"""

import os

import requests

from app.services.errors import ExternalAPIError

EVENTS_URL = "https://app.ticketmaster.com/discovery/v2/events.json"
REQUEST_TIMEOUT_SECONDS = 10


def search_events(city=None, keyword=None, size=20, start_date=None, end_date=None):
    """Search Ticketmaster for upcoming music events.

    At least one of city or keyword should be given; both are optional here
    so the caller can search by city, by artist, or by both.

    Args:
        city: Optional city name, for example "Indianapolis".
        keyword: Optional artist or event name to narrow the search.
        size: Maximum number of events to return.
        start_date: Optional ISO date (YYYY-MM-DD); only events on or after.
        end_date: Optional ISO date (YYYY-MM-DD); only events on or before.

    Returns:
        A list of normalized event dictionaries (see normalize_event).

    Raises:
        ExternalAPIError: If the API key is missing or Ticketmaster fails.
    """
    api_key = os.getenv("TICKETMASTER_API_KEY")
    if not api_key:
        raise ExternalAPIError("TICKETMASTER_API_KEY is not set in backend/.env", 500)

    params = {
        "apikey": api_key,
        "classificationName": "music",
        "sort": "date,asc",
        "size": size,
    }
    if city:
        params["city"] = city
    if keyword:
        params["keyword"] = keyword
    # Ticketmaster wants a full UTC timestamp, not a bare date.
    if start_date:
        params["startDateTime"] = f"{start_date}T00:00:00Z"
    if end_date:
        params["endDateTime"] = f"{end_date}T23:59:59Z"

    try:
        response = requests.get(EVENTS_URL, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
    except requests.RequestException as error:
        raise ExternalAPIError(f"Could not reach Ticketmaster: {error}") from error

    if response.status_code == 401:
        raise ExternalAPIError("Ticketmaster rejected the API key", 500)
    if response.status_code == 429:
        raise ExternalAPIError("Ticketmaster rate limit hit, try again shortly", 503)
    if not response.ok:
        raise ExternalAPIError(f"Ticketmaster returned status {response.status_code}")

    payload = response.json()

    # When a search has no results, Ticketmaster leaves out "_embedded".
    raw_events = payload.get("_embedded", {}).get("events", [])
    return [normalize_event(raw_event) for raw_event in raw_events]


EVENT_BY_ID_URL = "https://app.ticketmaster.com/discovery/v2/events/{event_id}.json"


def get_event(event_id):
    """Fetch a single event by its Ticketmaster id, with venue and artists.

    Returns:
        A normalized event dict, or None if the event no longer exists.

    Raises:
        ExternalAPIError: If the API key is missing or Ticketmaster fails.
    """
    api_key = os.getenv("TICKETMASTER_API_KEY")
    if not api_key:
        raise ExternalAPIError("TICKETMASTER_API_KEY is not set in backend/.env", 500)

    try:
        response = requests.get(
            EVENT_BY_ID_URL.format(event_id=event_id),
            params={"apikey": api_key},
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
    except requests.RequestException as error:
        raise ExternalAPIError(f"Could not reach Ticketmaster: {error}") from error

    if response.status_code == 404:
        return None
    if response.status_code == 401:
        raise ExternalAPIError("Ticketmaster rejected the API key", 500)
    if response.status_code == 429:
        raise ExternalAPIError("Ticketmaster rate limit hit, try again shortly", 503)
    if not response.ok:
        raise ExternalAPIError(f"Ticketmaster returned status {response.status_code}")

    return normalize_event(response.json())


def normalize_event(raw_event):
    """Convert one Ticketmaster event into the shape our frontend uses.

    Args:
        raw_event: A single entry from Ticketmaster's _embedded.events list.

    Returns:
        A dictionary with id, name, url, date, time, image, venue, and artists.
    """
    embedded = raw_event.get("_embedded", {})
    raw_venues = embedded.get("venues", [])
    raw_artists = embedded.get("attractions", [])
    start = raw_event.get("dates", {}).get("start", {})
    images = raw_event.get("images", [])

    venue = None
    if raw_venues:
        venue = normalize_venue(raw_venues[0])

    image_url = None
    if images:
        image_url = images[0].get("url")

    return {
        "id": raw_event.get("id"),
        "name": raw_event.get("name"),
        "url": raw_event.get("url"),
        "date": start.get("localDate"),
        "time": start.get("localTime"),
        "image": image_url,
        "venue": venue,
        "artists": [
            {"id": artist.get("id"), "name": artist.get("name")} for artist in raw_artists
        ],
    }


def normalize_venue(raw_venue):
    """Convert one Ticketmaster venue into a flat dictionary.

    Args:
        raw_venue: A single entry from an event's _embedded.venues list.

    Returns:
        A dictionary with id, name, address, city, state, latitude, longitude.
    """
    location = raw_venue.get("location", {})
    return {
        "id": raw_venue.get("id"),
        "name": raw_venue.get("name"),
        "address": raw_venue.get("address", {}).get("line1"),
        "city": raw_venue.get("city", {}).get("name"),
        "state": raw_venue.get("state", {}).get("stateCode"),
        "latitude": location.get("latitude"),
        "longitude": location.get("longitude"),
    }
