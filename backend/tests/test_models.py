"""Tests that the database tables work together."""

from app.extensions import db
from app.models import Artist, Event, Follow, Post, User, Venue


def test_follow_and_post_relationships(app):
    """A user can follow an artist and post on an event at a venue."""
    with app.app_context():
        user = User(email="fan@example.com", password_hash="x", display_name="Fan", home_city="Indianapolis")
        artist = Artist(name="The Headliners", ticketmaster_id="a-1")
        venue = Venue(name="Gainbridge Fieldhouse", city="Indianapolis", ticketmaster_id="v-1")
        event = Event(ticketmaster_id="tm-1", name="Big Show", artist=artist, venue=venue)
        db.session.add_all([user, artist, venue, event, Follow(user=user, artist=artist)])
        db.session.add(Post(event=event, user=user, body="Anyone want to carpool?"))
        db.session.commit()

        saved_user = db.session.execute(db.select(User)).scalar_one()
        assert saved_user.follows[0].artist.name == "The Headliners"

        saved_event = db.session.execute(db.select(Event)).scalar_one()
        assert saved_event.venue.name == "Gainbridge Fieldhouse"
        assert saved_event.posts[0].body == "Anyone want to carpool?"
