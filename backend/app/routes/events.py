"""Routes for searching concerts."""

from flask import Blueprint, jsonify, request

from app.services import ticketmaster

events_bp = Blueprint("events", __name__)

MAX_PAGE_SIZE = 50


@events_bp.route("/events")
def list_events():
    """Search upcoming concerts in a city.

    Query parameters:
        city: Required city name.
        q: Optional artist or event keyword.
        size: Optional number of results (default 20, max 50).

    Returns:
        JSON with a list of events, or a 400 error if city is missing.
    """
    city = request.args.get("city", "").strip()
    if not city:
        return jsonify(error="The 'city' query parameter is required"), 400

    keyword = request.args.get("q", "").strip() or None
    size = request.args.get("size", default=20, type=int)
    size = max(1, min(size, MAX_PAGE_SIZE))

    events = ticketmaster.search_events(city, keyword=keyword, size=size)
    return jsonify(city=city, count=len(events), events=events)
