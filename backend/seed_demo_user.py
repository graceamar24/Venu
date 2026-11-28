"""Seed a demo account so demo@venu.com / demo123 can log in.

Run once from the backend directory:
    .venv/bin/python seed_demo_user.py

This inserts the user directly (bypassing the normal 12-character password
rule) because it is a throwaway demo account. Safe to run repeatedly.
"""

from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

load_dotenv()

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402
from app.models import User  # noqa: E402

DEMO_EMAIL = "demo@venu.com"
DEMO_PASSWORD = "demo123"


def main():
    app = create_app()
    with app.app_context():
        existing = db.session.execute(
            db.select(User).filter_by(email=DEMO_EMAIL)
        ).scalar_one_or_none()
        if existing is not None:
            print(f"Demo user already exists (id={existing.id}).")
            return
        user = User(
            display_name="demo",
            email=DEMO_EMAIL,
            password_hash=generate_password_hash(DEMO_PASSWORD),
            home_city="Washington, D.C.",
        )
        db.session.add(user)
        db.session.commit()
        print(f"Created demo user {DEMO_EMAIL} / {DEMO_PASSWORD} (id={user.id}).")


if __name__ == "__main__":
    main()
