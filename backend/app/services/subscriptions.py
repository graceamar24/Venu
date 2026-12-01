"""Event subscription logic: caching events and linking users to them."""

from datetime import date

from app.extensions import db
from app.models import Event, Subscription, User
from app.services.accounts import AccountError


def _parse_date(value):
    """Turn an ISO date string into a date, or None if missing/invalid."""
    if not value:
        return None
    try:
        return date.fromisoformat(value[:10])
    except (ValueError, TypeError):
        return None


def _cache_event(event_data):
    """Find or create the Event row for a Ticketmaster event payload.

    Args:
        event_data: A normalized event dict from the frontend (must have a
            Ticketmaster id and name).

    Returns:
        The stored Event row.
    """
    tm_id = event_data.get("id")
    if not tm_id or not event_data.get("name"):
        raise AccountError("Event id and name are required")

    event = db.session.execute(
        db.select(Event).filter_by(ticketmaster_id=tm_id)
    ).scalar_one_or_none()
    if event is None:
        event = Event(
            ticketmaster_id=tm_id,
            name=event_data["name"],
            start_date=_parse_date(event_data.get("date")),
            url=event_data.get("url"),
        )
        db.session.add(event)
        db.session.flush()  # assigns event.id without committing yet
    return event


def subscribe(user_id, event_data):
    """Subscribe a user to an event, caching the event first.

    Returns:
        The stored event's public fields.

    Raises:
        AccountError: If the user does not exist or event data is invalid.
    """
    user = db.session.get(User, user_id)
    if user is None:
        raise AccountError("User not found", 404)

    event = _cache_event(event_data)

    existing = db.session.get(Subscription, (user_id, event.id))
    if existing is None:
        db.session.add(Subscription(user_id=user_id, event_id=event.id))
    db.session.commit()
    return public_event(event)


def unsubscribe(user_id, event_tm_id):
    """Remove a user's subscription to an event (by Ticketmaster id)."""
    event = db.session.execute(
        db.select(Event).filter_by(ticketmaster_id=event_tm_id)
    ).scalar_one_or_none()
    if event is not None:
        sub = db.session.get(Subscription, (user_id, event.id))
        if sub is not None:
            db.session.delete(sub)
            db.session.commit()


def is_subscribed(user_id, event_tm_id):
    """Return True if the user is subscribed to the event (by Ticketmaster id)."""
    event = db.session.execute(
        db.select(Event).filter_by(ticketmaster_id=event_tm_id)
    ).scalar_one_or_none()
    if event is None:
        return False
    return db.session.get(Subscription, (user_id, event.id)) is not None


def list_subscriptions(user_id):
    """Return the events a user is subscribed to, newest subscription first."""
    subs = db.session.execute(
        db.select(Subscription)
        .filter_by(user_id=user_id)
        .order_by(Subscription.created_at.desc())
    ).scalars()
    return [public_event(sub.event) for sub in subs]


def public_event(event):
    """Public fields of a cached event."""
    return {
        "id": event.ticketmaster_id,
        "name": event.name,
        "date": event.start_date.isoformat() if event.start_date else None,
        "url": event.url,
    }
