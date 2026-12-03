"""Event board logic: posts and one-level replies on a cached event."""

from app.extensions import db
from app.models import Event, Post, User
from app.services.accounts import AccountError
from app.services.subscriptions import _cache_event

MAX_BODY_LENGTH = 1000


def public_post(post, with_replies=False):
    """Shape one post for the frontend, optionally with its replies."""
    data = {
        "id": post.id,
        "body": post.body,
        "created_at": post.created_at.isoformat() if post.created_at else None,
        "author": {
            "id": post.user.id,
            "display_name": post.user.display_name,
        },
        "parent_id": post.parent_id,
    }
    if with_replies:
        replies = sorted(post.replies, key=lambda r: r.created_at or r.id)
        data["replies"] = [public_post(reply) for reply in replies]
    return data


def list_posts(event_tm_id):
    """Return top-level posts (with nested replies) for an event.

    Oldest first, so a thread reads top to bottom. Returns an empty list if
    the event has never been cached (no posts yet).
    """
    event = db.session.execute(
        db.select(Event).filter_by(ticketmaster_id=event_tm_id)
    ).scalar_one_or_none()
    if event is None:
        return []

    top_level = db.session.execute(
        db.select(Post)
        .filter_by(event_id=event.id, parent_id=None)
        .order_by(Post.created_at)
    ).scalars()
    return [public_post(post, with_replies=True) for post in top_level]


def create_post(user_id, event_data, body, parent_id=None):
    """Create a post or reply on an event's board.

    Args:
        user_id: The author's user id.
        event_data: Normalized event dict (used to cache the event if needed).
        body: The post text.
        parent_id: If set, this is a reply to that post.

    Returns:
        The created post (with replies if it is top-level).

    Raises:
        AccountError: If the user is missing, the body is empty/too long, or
            the parent reply target is invalid.
    """
    user = db.session.get(User, user_id)
    if user is None:
        raise AccountError("User not found", 404)

    body = (body or "").strip()
    if not body:
        raise AccountError("Post cannot be empty")
    if len(body) > MAX_BODY_LENGTH:
        raise AccountError(f"Post must be under {MAX_BODY_LENGTH} characters")

    event = _cache_event(event_data)

    resolved_parent = None
    if parent_id is not None:
        parent = db.session.get(Post, parent_id)
        # Only allow replies to a top-level post on this same event.
        if parent is None or parent.event_id != event.id or parent.parent_id is not None:
            raise AccountError("Invalid reply target")
        resolved_parent = parent.id

    post = Post(event_id=event.id, user_id=user_id, body=body, parent_id=resolved_parent)
    db.session.add(post)
    db.session.commit()

    # Reload with the author relationship populated.
    db.session.refresh(post)
    return public_post(post, with_replies=resolved_parent is None)
