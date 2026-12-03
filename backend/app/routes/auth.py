"""Routes for creating accounts, logging in, and finding users."""

from flask import Blueprint, jsonify, request, session

from app.services import accounts

auth_bp = Blueprint("auth", __name__)


def _login_session(user):
    """Store the logged-in user's id in the signed session cookie."""
    session["user_id"] = user["id"]
    session.permanent = True


@auth_bp.route("/users")
def list_users():
    """Search users by display name.

    Query parameters:
        q: Text to match against display names (required).

    Returns:
        JSON with a list of matching users (public fields only).
    """
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify(error="The 'q' query parameter is required"), 400

    exclude = request.args.get("exclude", type=int)
    users = accounts.search_users(query, exclude_user_id=exclude)
    return jsonify(query=query, count=len(users), users=users)


@auth_bp.route("/users/<int:user_id>")
def get_user(user_id):
    """Return a single user's public profile by id."""
    return jsonify(user=accounts.get_user(user_id))


@auth_bp.route("/users/<int:user_id>", methods=["PATCH"])
def update_user(user_id):
    """Update a user's profile fields.

    Accepts a JSON body with any of display_name, bio, favorite_genres,
    home_city. Returns the updated user.
    """
    data = request.get_json(silent=True) or {}
    user = accounts.update_profile(
        user_id,
        display_name=data.get("display_name"),
        bio=data.get("bio"),
        favorite_genres=data.get("favorite_genres"),
        home_city=data.get("home_city"),
        avatar=data.get("avatar"),
    )
    return jsonify(user=user)


@auth_bp.route("/signup", methods=["POST"])
def signup():
    """Create a new account.

    Expects a JSON body with display_name, email, password, and an
    optional home_city.

    Returns:
        JSON with the new user's public fields (201), or an error.
    """
    data = request.get_json(silent=True) or {}
    user = accounts.create_user(
        display_name=data.get("display_name"),
        email=data.get("email"),
        password=data.get("password"),
        home_city=data.get("home_city"),
    )
    _login_session(user)
    return jsonify(user=user), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    """Check login credentials.

    Expects a JSON body with email and password.

    Returns:
        JSON with the user's public fields, or a 401 error.
    """
    data = request.get_json(silent=True) or {}
    user = accounts.authenticate(
        email=data.get("email"),
        password=data.get("password"),
    )
    _login_session(user)
    return jsonify(user=user)


@auth_bp.route("/me")
def me():
    """Return the currently logged-in user, or null if there is no session."""
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify(user=None)
    try:
        return jsonify(user=accounts.get_user(user_id))
    except accounts.AccountError:
        # The stored id no longer matches a user; clear the stale session.
        session.clear()
        return jsonify(user=None)


@auth_bp.route("/logout", methods=["POST"])
def logout():
    """Clear the session cookie."""
    session.clear()
    return jsonify(ok=True)
