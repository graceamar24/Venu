"""Client for the Ticketmaster Attractions (artists) API.

Note: Ticketmaster provides an artist's name, genre and images, but not a
prose biography. Callers should treat the description as unavailable.
"""

import os

import requests

from app.services.errors import ExternalAPIError

ATTRACTIONS_URL = "https://app.ticketmaster.com/discovery/v2/attractions.json"
REQUEST_TIMEOUT_SECONDS = 10


def search_artists(keyword, size=10):
    """Search Ticketmaster for music artists by name.

    Args:
        keyword: Artist name to search for.
        size: Maximum number of results.

    Returns:
        A list of normalized artist dictionaries (see normalize_artist).

    Raises:
        ExternalAPIError: If the API key is missing or Ticketmaster fails.
    """
    api_key = os.getenv("TICKETMASTER_API_KEY")
    if not api_key:
        raise ExternalAPIError("TICKETMASTER_API_KEY is not set in backend/.env", 500)

    params = {
        "apikey": api_key,
        "keyword": keyword,
        "classificationName": "music",
        "size": size,
    }

    try:
        response = requests.get(ATTRACTIONS_URL, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
    except requests.RequestException as error:
        raise ExternalAPIError(f"Could not reach Ticketmaster: {error}") from error

    if response.status_code == 401:
        raise ExternalAPIError("Ticketmaster rejected the API key", 500)
    if response.status_code == 429:
        raise ExternalAPIError("Ticketmaster rate limit hit, try again shortly", 503)
    if not response.ok:
        raise ExternalAPIError(f"Ticketmaster returned status {response.status_code}")

    raw_artists = response.json().get("_embedded", {}).get("attractions", [])
    return [normalize_artist(raw) for raw in raw_artists]


def normalize_artist(raw_artist):
    """Convert one Ticketmaster attraction into the shape our frontend uses.

    Returns:
        A dict with id, name, genre, image, and url. Genre comes from the
        attraction's primary classification when present.
    """
    images = raw_artist.get("images", [])
    image_url = images[0].get("url") if images else None

    genre = None
    classifications = raw_artist.get("classifications", [])
    if classifications:
        genre = classifications[0].get("genre", {}).get("name")
        if genre in (None, "Undefined"):
            genre = classifications[0].get("segment", {}).get("name")

    return {
        "id": raw_artist.get("id"),
        "name": raw_artist.get("name"),
        "genre": genre,
        "image": image_url,
        "url": raw_artist.get("url"),
    }
