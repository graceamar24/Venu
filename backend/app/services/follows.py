"""Artist-follow logic: caching artists and linking users to them.

Mirrors services/subscriptions.py, but for artists instead of events.
"""

from app.extensions import db
from app.models import Artist, Follow, User
from app.services.accounts import AccountError


def _cache_artist(artist_data):
    """Find or create the Artist row for a Ticketmaster artist payload.

    Args:
        artist_data: A normalized artist dict from the frontend (must have a
            Ticketmaster id and name).

    Returns:
        The stored Artist row.
    """
    tm_id = artist_data.get("id")
    name = artist_data.get("name")
    if not tm_id or not name:
        raise AccountError("Artist id and name are required")

    image_url = artist_data.get("image")

    artist = db.session.execute(
        db.select(Artist).filter_by(ticketmaster_id=tm_id)
    ).scalar_one_or_none()
    if artist is None:
        artist = Artist(ticketmaster_id=tm_id, name=name, image_url=image_url)
        db.session.add(artist)
        db.session.flush()  # assigns artist.id without committing yet
    elif image_url and not artist.image_url:
        # Backfill the image if we didn't have it when first cached.
        artist.image_url = image_url
    return artist


def follow_artist(user_id, artist_data):
    """Follow an artist for a user, caching the artist first.

    Returns:
        The stored artist's public fields.

    Raises:
        AccountError: If the user does not exist or artist data is invalid.
    """
    user = db.session.get(User, user_id)
    if user is None:
        raise AccountError("User not found", 404)

    artist = _cache_artist(artist_data)

    existing = db.session.get(Follow, (user_id, artist.id))
    if existing is None:
        db.session.add(Follow(user_id=user_id, artist_id=artist.id))
    db.session.commit()
    return public_artist(artist)


def unfollow_artist(user_id, artist_tm_id):
    """Remove a user's follow of an artist (by Ticketmaster id)."""
    artist = db.session.execute(
        db.select(Artist).filter_by(ticketmaster_id=artist_tm_id)
    ).scalar_one_or_none()
    if artist is not None:
        follow = db.session.get(Follow, (user_id, artist.id))
        if follow is not None:
            db.session.delete(follow)
            db.session.commit()


def is_following(user_id, artist_tm_id):
    """Return True if the user follows the artist (by Ticketmaster id)."""
    artist = db.session.execute(
        db.select(Artist).filter_by(ticketmaster_id=artist_tm_id)
    ).scalar_one_or_none()
    if artist is None:
        return False
    return db.session.get(Follow, (user_id, artist.id)) is not None


def list_follows(user_id):
    """Return the artists a user follows, newest follow first."""
    follows = db.session.execute(
        db.select(Follow)
        .filter_by(user_id=user_id)
        .order_by(Follow.created_at.desc())
    ).scalars()
    return [public_artist(follow.artist) for follow in follows]


def public_artist(artist):
    """Public fields of a cached artist."""
    return {
        "id": artist.ticketmaster_id,
        "name": artist.name,
        "image": artist.image_url,
    }
