"""Flask application factory for the Concert Companion backend."""

import os

from flask import Flask, jsonify
from flask_cors import CORS

from app.extensions import db
from app.services.accounts import AccountError
from app.services.errors import ExternalAPIError


def create_app(test_config=None):
    """Build and configure the Flask app.

    Args:
        test_config: Optional dict of settings that override the defaults,
            used by the tests to point at an in-memory database.

    Returns:
        A configured Flask application instance.
    """
    app = Flask(__name__)

    # Use DATABASE_URL (e.g. a PostgreSQL URL) when it is set, and fall back
    # to a local SQLite file otherwise. SQLite lives in backend/instance/.
    database_url = os.getenv("DATABASE_URL", "sqlite:///concert.db")
    app.config.from_mapping(SQLALCHEMY_DATABASE_URI=database_url)
    if test_config:
        app.config.update(test_config)

    # Allow the React dev server to call the API directly if the Vite
    # proxy is not being used.
    CORS(app, resources={r"/api/*": {"origins": ["http://localhost:5173"]}})

    db.init_app(app)

    # Imported here so the models register themselves with SQLAlchemy first.
    from app import models  # noqa: F401
    from app.routes.auth import auth_bp
    from app.routes.events import events_bp
    from app.routes.health import health_bp
    from app.routes.setlists import setlists_bp

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(events_bp, url_prefix="/api")
    app.register_blueprint(setlists_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api")

    @app.errorhandler(ExternalAPIError)
    def handle_external_api_error(error):
        """Turn a failed outside API call into a clean JSON error."""
        return jsonify(error=error.message), error.status_code

    @app.errorhandler(AccountError)
    def handle_account_error(error):
        """Turn a signup/login problem into a clean JSON error."""
        return jsonify(error=error.message), error.status_code

    # Create any missing tables. Safe to run on every start.
    with app.app_context():
        db.create_all()

    return app
