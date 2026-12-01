"""Routes for following artists."""

from flask import Blueprint, jsonify, request

from app.services import follows

follows_bp = Blueprint("follows", __name__)


@follows_bp.route("/users/<int:user_id>/follows")
def list_follows(user_id):
    """List the artists a user follows."""
    artists = follows.list_follows(user_id)
    return jsonify(count=len(artists), artists=artists)


@follows_bp.route("/users/<int:user_id>/follows", methods=["POST"])
def follow(user_id):
    """Follow an artist.

    Expects a JSON body with the artist's fields (id, name).
    """
    data = request.get_json(silent=True) or {}
    artist = follows.follow_artist(user_id, data.get("artist") or data)
    return jsonify(artist=artist), 201


@follows_bp.route("/users/<int:user_id>/follows/<artist_tm_id>")
def follow_status(user_id, artist_tm_id):
    """Return whether the user follows this artist."""
    return jsonify(following=follows.is_following(user_id, artist_tm_id))


@follows_bp.route("/users/<int:user_id>/follows/<artist_tm_id>", methods=["DELETE"])
def unfollow(user_id, artist_tm_id):
    """Remove a user's follow of an artist (by Ticketmaster id)."""
    follows.unfollow_artist(user_id, artist_tm_id)
    return jsonify(ok=True)
