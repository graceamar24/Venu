"""Routes for subscribing to event boards."""

from flask import Blueprint, jsonify, request

from app.services import subscriptions

subscriptions_bp = Blueprint("subscriptions", __name__)


@subscriptions_bp.route("/users/<int:user_id>/subscriptions")
def list_subscriptions(user_id):
    """List the events a user is subscribed to."""
    events = subscriptions.list_subscriptions(user_id)
    return jsonify(count=len(events), events=events)


@subscriptions_bp.route("/users/<int:user_id>/subscriptions", methods=["POST"])
def subscribe(user_id):
    """Subscribe a user to an event.

    Expects a JSON body with the event's fields (id, name, date, url).
    """
    data = request.get_json(silent=True) or {}
    event = subscriptions.subscribe(user_id, data.get("event") or data)
    return jsonify(event=event), 201


@subscriptions_bp.route("/users/<int:user_id>/subscriptions/<event_tm_id>")
def subscription_status(user_id, event_tm_id):
    """Return whether the user is subscribed to this event."""
    return jsonify(subscribed=subscriptions.is_subscribed(user_id, event_tm_id))


@subscriptions_bp.route(
    "/users/<int:user_id>/subscriptions/<event_tm_id>", methods=["DELETE"]
)
def unsubscribe(user_id, event_tm_id):
    """Remove a user's subscription to an event (by Ticketmaster id)."""
    subscriptions.unsubscribe(user_id, event_tm_id)
    return jsonify(ok=True)
