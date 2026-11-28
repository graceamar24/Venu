"""Account logic: creating users and checking login credentials.

Routes call these functions; password hashing and the database details
stay in this file.
"""

from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db
from app.models import User

MIN_PASSWORD_LENGTH = 12


class AccountError(Exception):
    """Raised for an invalid signup or login attempt.

    Attributes:
        message: Human readable description of what went wrong.
        status_code: HTTP status the route should return.
    """

    def __init__(self, message, status_code=400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def public_user(user):
    """Return the safe, public-facing fields of a user (never the hash)."""
    return {
        "id": user.id,
        "email": user.email,
        "display_name": user.display_name,
        "home_city": user.home_city,
    }


def create_user(display_name, email, password, home_city=None):
    """Create and store a new user with a hashed password.

    Args:
        display_name: Public display name (required).
        email: Login email (required, must be unique).
        password: Plaintext password (required, min length enforced here).
        home_city: Optional home city.

    Returns:
        The public fields of the newly created user.

    Raises:
        AccountError: If a field is missing/invalid or the email is taken.
    """
    display_name = (display_name or "").strip()
    email = (email or "").strip().lower()
    password = password or ""
    home_city = (home_city or "").strip() or None

    if not display_name:
        raise AccountError("Display name is required")
    if not email:
        raise AccountError("Email is required")
    if len(password) < MIN_PASSWORD_LENGTH:
        raise AccountError(f"Password must be at least {MIN_PASSWORD_LENGTH} characters")

    existing = db.session.execute(
        db.select(User).filter_by(email=email)
    ).scalar_one_or_none()
    if existing is not None:
        raise AccountError("An account with this email already exists", 409)

    user = User(
        display_name=display_name,
        email=email,
        password_hash=generate_password_hash(password),
        home_city=home_city,
    )
    db.session.add(user)
    db.session.commit()
    return public_user(user)


def search_users(query, limit=20):
    """Find users whose display name contains the query (case-insensitive).

    Args:
        query: Text to match against display names.
        limit: Maximum number of results to return.

    Returns:
        A list of public user dictionaries. Empty if the query is blank
        or nothing matches.
    """
    query = (query or "").strip()
    if not query:
        return []

    # ilike does a case-insensitive match; escape the user's wildcards so a
    # literal % or _ in their input is treated as text, not a pattern.
    escaped = query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    pattern = f"%{escaped}%"

    results = db.session.execute(
        db.select(User)
        .filter(User.display_name.ilike(pattern))
        .order_by(User.display_name)
        .limit(limit)
    ).scalars()
    return [public_profile(user) for user in results]


def public_profile(user):
    """Public search-result fields for a user (no email, no hash)."""
    return {
        "id": user.id,
        "display_name": user.display_name,
        "home_city": user.home_city,
    }


def authenticate(email, password):
    """Check an email/password pair against the stored hash.

    Args:
        email: Login email.
        password: Plaintext password to verify.

    Returns:
        The public fields of the user on success.

    Raises:
        AccountError: If the credentials do not match any account.
    """
    email = (email or "").strip().lower()
    password = password or ""

    user = db.session.execute(
        db.select(User).filter_by(email=email)
    ).scalar_one_or_none()

    # Same message whether the email is unknown or the password is wrong,
    # so we do not reveal which emails are registered.
    if user is None or not check_password_hash(user.password_hash, password):
        raise AccountError("Incorrect email or password", 401)

    return public_user(user)
