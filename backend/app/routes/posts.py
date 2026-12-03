"""Routes for the event board (posts and replies)."""

from flask import Blueprint, jsonify, request

from app.services import posts

posts_bp = Blueprint("posts", __name__)


@posts_bp.route("/events/<event_tm_id>/posts")
def list_posts(event_tm_id):
    """List the board posts (with nested replies) for an event."""
    result = posts.list_posts(event_tm_id)
    return jsonify(count=len(result), posts=result)


@posts_bp.route("/events/<event_tm_id>/posts", methods=["POST"])
def create_post(event_tm_id):
    """Create a post or reply on an event's board.

    Expects a JSON body with:
        user_id: the author's id (required)
        body: the post text (required)
        parent_id: optional, set when replying to a post
        event: optional event fields used to cache the event the first time
    """
    data = request.get_json(silent=True) or {}
    event_data = data.get("event") or {"id": event_tm_id, "name": data.get("event_name")}
    post = posts.create_post(
        user_id=data.get("user_id"),
        event_data=event_data,
        body=data.get("body"),
        parent_id=data.get("parent_id"),
    )
    return jsonify(post=post), 201
