"""Flask application factory for the Concert Companion backend."""

import os

from flask import Flask, jsonify
from flask_cors import CORS

from app.extensions import db, migrate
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
    # In production (frontend and backend on different domains) the session
    # cookie must be SameSite=None and Secure so the browser sends it.
    is_production = os.getenv("FLASK_ENV") == "production"
    app.config.from_mapping(
        SQLALCHEMY_DATABASE_URI=database_url,
        # Signs the session cookie. Set a real value in the environment for
        # production; this fallback keeps local dev working.
        SECRET_KEY=os.getenv("SECRET_KEY", "dev-only-insecure-key"),
        SESSION_COOKIE_SAMESITE="None" if is_production else "Lax",
        SESSION_COOKIE_SECURE=is_production,
    )
    if test_config:
        app.config.update(test_config)

    # Allowed browser origins. Local dev always works; in production set
    # FRONTEND_ORIGIN to the deployed frontend URL (e.g. the Vercel domain).
    allowed_origins = ["http://localhost:5173", "http://localhost:5174"]
    frontend_origin = os.getenv("FRONTEND_ORIGIN")
    if frontend_origin:
        allowed_origins.append(frontend_origin)

    # supports_credentials lets the browser send and store the session cookie.
    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True,
    )

    db.init_app(app)
    migrate.init_app(app, db)

    # Imported here so the models register themselves with SQLAlchemy first.
    from app import models  # noqa: F401
    from app.routes.artists import artists_bp
    from app.routes.auth import auth_bp
    from app.routes.events import events_bp
    from app.routes.follows import follows_bp
    from app.routes.health import health_bp
    from app.routes.posts import posts_bp
    from app.routes.setlists import setlists_bp
    from app.routes.subscriptions import subscriptions_bp

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(events_bp, url_prefix="/api")
    app.register_blueprint(setlists_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(subscriptions_bp, url_prefix="/api")
    app.register_blueprint(artists_bp, url_prefix="/api")
    app.register_blueprint(follows_bp, url_prefix="/api")
    app.register_blueprint(posts_bp, url_prefix="/api")

    @app.errorhandler(ExternalAPIError)
    def handle_external_api_error(error):
        """Turn a failed outside API call into a clean JSON error."""
        return jsonify(error=error.message), error.status_code

    @app.errorhandler(AccountError)
    def handle_account_error(error):
        """Turn a signup/login problem into a clean JSON error."""
        return jsonify(error=error.message), error.status_code

    # In tests we use a throwaway in-memory database, so build tables directly.
    # For normal runs the schema is managed by Flask-Migrate (`flask db upgrade`).
    if test_config and test_config.get("TESTING"):
        with app.app_context():
            db.create_all()

    return app
