"""Routes for searching concerts."""

from flask import Blueprint, jsonify, request

from app.services import ticketmaster

events_bp = Blueprint("events", __name__)

MAX_PAGE_SIZE = 50


@events_bp.route("/events")
def list_events():
    """Search upcoming concerts by city, artist, or both.

    Query parameters:
        city: Optional city name.
        q: Optional artist or event keyword.
        size: Optional number of results (default 20, max 50).

    At least one of city or q must be provided.

    Returns:
        JSON with a list of events, or a 400 error if both city and q
        are missing.
    """
    city = request.args.get("city", "").strip()
    keyword = request.args.get("q", "").strip()
    if not city and not keyword:
        return jsonify(error="Provide a city, an artist, or both"), 400

    size = request.args.get("size", default=20, type=int)
    size = max(1, min(size, MAX_PAGE_SIZE))

    # Optional date range as ISO dates (YYYY-MM-DD). Passed straight through
    # to the service, which formats them for Ticketmaster.
    start_date = request.args.get("start_date", "").strip() or None
    end_date = request.args.get("end_date", "").strip() or None

    events = ticketmaster.search_events(
        city or None,
        keyword=keyword or None,
        size=size,
        start_date=start_date,
        end_date=end_date,
    )
    return jsonify(city=city, count=len(events), events=events)


@events_bp.route("/events/<event_id>")
def get_event(event_id):
    """Fetch a single event's full details (venue, artists) by id."""
    event = ticketmaster.get_event(event_id)
    if event is None:
        return jsonify(error="Event not found"), 404
    return jsonify(event=event)
