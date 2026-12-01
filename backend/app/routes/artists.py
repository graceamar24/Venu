"""Routes for searching artists."""

from flask import Blueprint, jsonify, request

from app.services import artists

artists_bp = Blueprint("artists", __name__)


@artists_bp.route("/artists")
def list_artists():
    """Search artists by name.

    Query parameters:
        q: Artist name to search for (required).

    Returns:
        JSON with a list of matching artists.
    """
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify(error="The 'q' query parameter is required"), 400

    results = artists.search_artists(query)
    return jsonify(query=query, count=len(results), artists=results)
