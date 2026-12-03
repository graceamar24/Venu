"""Health-check route used to confirm the backend is running."""

from flask import Blueprint, jsonify

health_bp = Blueprint("health", __name__)


@health_bp.route("/hello")
def hello():
    """Return a short message so we can verify the server responds.

    Returns:
        A JSON response with a greeting message.
    """
    return jsonify(message="Concert app backend is running")

