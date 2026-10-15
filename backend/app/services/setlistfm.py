"""Client for the setlist.fm API.

Routes call search_setlists(); setlist.fm's JSON shape stays in this file.
"""

import os
from datetime import datetime

import requests

from app.services.errors import ExternalAPIError

SETLISTS_URL = "https://api.setlist.fm/rest/1.0/search/setlists"
REQUEST_TIMEOUT_SECONDS = 10


def search_setlists(artist_name, limit=5):
    """Fetch recent setlists for an artist, skipping ones with no songs.

    Args:
        artist_name: Artist name to search for.
        limit: Maximum number of setlists to return.

    Returns:
        A list of normalized setlist dictionaries, newest first. The list is
        empty when the artist has no setlists on record.

    Raises:
        ExternalAPIError: If the API key is missing or setlist.fm fails.
    """
    api_key = os.getenv("SETLISTFM_API_KEY")
    if not api_key:
        raise ExternalAPIError("SETLISTFM_API_KEY is not set in backend/.env", 500)

    headers = {"x-api-key": api_key, "Accept": "application/json"}

    try:
        response = requests.get(
            SETLISTS_URL,
            headers=headers,
            params={"artistName": artist_name, "p": 1},
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
    except requests.RequestException as error:
        raise ExternalAPIError(f"Could not reach setlist.fm: {error}") from error

    # setlist.fm answers 404 when an artist has no setlists. That is not an error for us.
    if response.status_code == 404:
        return []
    if response.status_code in (401, 403):
        raise ExternalAPIError("setlist.fm rejected the API key", 500)
    if response.status_code == 429:
        raise ExternalAPIError("setlist.fm rate limit hit, try again shortly", 503)
    if not response.ok:
        raise ExternalAPIError(f"setlist.fm returned status {response.status_code}")

    setlists = []
    for raw_setlist in response.json().get("setlist", []):
        normalized = normalize_setlist(raw_setlist)
        if normalized["songs"]:
            setlists.append(normalized)
        if len(setlists) >= limit:
            break
    return setlists


def normalize_setlist(raw_setlist):
    """Convert one setlist.fm setlist into the shape our frontend uses.

    Args:
        raw_setlist: A single entry from setlist.fm's "setlist" list.

    Returns:
        A dictionary with id, date (ISO format), artist, venue, city, and a
        flat list of song names.
    """
    venue = raw_setlist.get("venue", {})
    songs = []
    for set_block in raw_setlist.get("sets", {}).get("set", []):
        for song in set_block.get("song", []):
            song_name = song.get("name")
            if song_name:
                songs.append(song_name)

    return {
        "id": raw_setlist.get("id"),
        "date": parse_event_date(raw_setlist.get("eventDate")),
        "artist": raw_setlist.get("artist", {}).get("name"),
        "venue": venue.get("name"),
        "city": venue.get("city", {}).get("name"),
        "songs": songs,
    }


def parse_event_date(raw_date):
    """Turn setlist.fm's dd-MM-yyyy date into YYYY-MM-DD.

    Args:
        raw_date: A date string like "14-06-2025", or None.

    Returns:
        An ISO date string, or None if the input is missing or malformed.
    """
    if not raw_date:
        return None
    try:
        return datetime.strptime(raw_date, "%d-%m-%Y").date().isoformat()
    except ValueError:
        return None
