"""Routes for artist setlists."""

from flask import Blueprint, jsonify, request

from app.services import setlistfm

setlists_bp = Blueprint("setlists", __name__)


@setlists_bp.route("/setlists")
def list_setlists():
    """Return recent setlists for an artist.

    Query parameters:
        artist: Required artist name.

    Returns:
        JSON with a list of setlists, or a 400 error if artist is missing.
    """
    artist = request.args.get("artist", "").strip()
    if not artist:
        return jsonify(error="The 'artist' query parameter is required"), 400

    setlists = setlistfm.search_setlists(artist)
    return jsonify(artist=artist, count=len(setlists), setlists=setlists)
