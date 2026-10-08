"""Flask application factory for the Concert Companion backend."""

from flask import Flask
from flask_cors import CORS


def create_app():
    """Build and configure the Flask app.

    Returns:
        A configured Flask application instance.
    """
    app = Flask(__name__)

    # Allow the React dev server to call the API directly if the Vite
    # proxy is not being used.
    CORS(app, resources={r"/api/*": {"origins": ["http://localhost:5173"]}})

    # Register route blueprints. Add new ones here as features grow.
    from app.routes.health import health_bp

    app.register_blueprint(health_bp, url_prefix="/api")

    return app
