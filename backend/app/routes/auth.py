"""Routes for creating accounts, logging in, and finding users."""

from flask import Blueprint, jsonify, request

from app.services import accounts

auth_bp = Blueprint("auth", __name__)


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

    users = accounts.search_users(query)
    return jsonify(query=query, count=len(users), users=users)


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
    return jsonify(user=user)
