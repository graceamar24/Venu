"""Database tables for Venu. 

One class is one table, and one instance of a class is one row.
"""

from datetime import datetime, timezone

from app.extensions import db


def utc_now():
    """Return the current time as a timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


class User(db.Model):
    """A person with an account."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    display_name = db.Column(db.String(80), nullable=False)
    home_city = db.Column(db.String(120))
    bio = db.Column(db.Text)
    favorite_genres = db.Column(db.String(255))
    # A small profile image stored as a base64 data URL. Fine for a demo;
    # production would upload to object storage and keep only a URL here.
    avatar = db.Column(db.Text)
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    follows = db.relationship("Follow", back_populates="user", cascade="all, delete-orphan")
    subscriptions = db.relationship(
        "Subscription", back_populates="user", cascade="all, delete-orphan"
    )


class Artist(db.Model):
    """An artist, identified by the IDs the outside APIs use."""

    __tablename__ = "artists"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    ticketmaster_id = db.Column(db.String(64), unique=True)
    musicbrainz_id = db.Column(db.String(64), unique=True)
    image_url = db.Column(db.String(500))

    followers = db.relationship("Follow", back_populates="artist", cascade="all, delete-orphan")


class Follow(db.Model):
    """Links a user to an artist they follow. The pair is the primary key."""

    __tablename__ = "follows"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), primary_key=True)
    artist_id = db.Column(db.Integer, db.ForeignKey("artists.id"), primary_key=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    user = db.relationship("User", back_populates="follows")
    artist = db.relationship("Artist", back_populates="followers")


class Venue(db.Model):
    """A concert venue, including the guidelines we curate by hand."""

    __tablename__ = "venues"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    city = db.Column(db.String(120))
    state = db.Column(db.String(10))
    address = db.Column(db.String(255))
    ticketmaster_id = db.Column(db.String(64), unique=True)

    # Hand-entered fields. No API provides these.
    bag_policy = db.Column(db.Text)
    reentry_policy = db.Column(db.Text)
    prohibited_items = db.Column(db.Text)
    transit_notes = db.Column(db.Text)
    last_verified = db.Column(db.Date)

    events = db.relationship("Event", back_populates="venue")


class Event(db.Model):
    """A concert, cached from Ticketmaster so the community board has something to attach to."""

    __tablename__ = "events"

    id = db.Column(db.Integer, primary_key=True)
    ticketmaster_id = db.Column(db.String(64), unique=True, nullable=False)
    name = db.Column(db.String(255), nullable=False)
    start_date = db.Column(db.Date)
    url = db.Column(db.String(500))
    artist_id = db.Column(db.Integer, db.ForeignKey("artists.id"))
    venue_id = db.Column(db.Integer, db.ForeignKey("venues.id"))
    cached_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    artist = db.relationship("Artist")
    venue = db.relationship("Venue", back_populates="events")
    posts = db.relationship("Post", back_populates="event", cascade="all, delete-orphan")


class Post(db.Model):
    """A comment on an event's community board."""

    __tablename__ = "posts"

    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey("events.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    # A top-level post has parent_id = None; a reply points at its parent post.
    parent_id = db.Column(db.Integer, db.ForeignKey("posts.id"))
    body = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    event = db.relationship("Event", back_populates="posts")
    user = db.relationship("User")
    reports = db.relationship("Report", back_populates="post", cascade="all, delete-orphan")
    replies = db.relationship(
        "Post",
        backref=db.backref("parent", remote_side=[id]),
        cascade="all, delete-orphan",
    )


class Report(db.Model):
    """A user flagging a post for review."""

    __tablename__ = "reports"

    id = db.Column(db.Integer, primary_key=True)
    post_id = db.Column(db.Integer, db.ForeignKey("posts.id"), nullable=False)
    reporter_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    reason = db.Column(db.String(500))
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    post = db.relationship("Post", back_populates="reports")
    reporter = db.relationship("User")


class Subscription(db.Model):
    """Links a user to an event they subscribed to. The pair is the key."""

    __tablename__ = "subscriptions"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey("events.id"), primary_key=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    user = db.relationship("User", back_populates="subscriptions")
    event = db.relationship("Event")
