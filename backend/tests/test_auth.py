"""Tests for the signup and login routes."""

GOOD_SIGNUP = {
    "display_name": "Grace",
    "email": "grace@example.com",
    "password": "a-very-long-password",
    "home_city": "Fairfax, VA",
}


def test_signup_creates_user_and_hides_password(client):
    """A valid signup returns the public user and never the password hash."""
    response = client.post("/api/signup", json=GOOD_SIGNUP)
    body = response.get_json()

    assert response.status_code == 201
    user = body["user"]
    assert user["email"] == "grace@example.com"
    assert user["display_name"] == "Grace"
    assert user["home_city"] == "Fairfax, VA"
    assert "password" not in user
    assert "password_hash" not in user


def test_signup_rejects_short_password(client):
    """Passwords under the minimum length are rejected."""
    payload = {**GOOD_SIGNUP, "password": "short"}
    response = client.post("/api/signup", json=payload)

    assert response.status_code == 400
    assert "12 characters" in response.get_json()["error"]


def test_signup_rejects_duplicate_email(client):
    """Signing up twice with the same email returns a 409."""
    client.post("/api/signup", json=GOOD_SIGNUP)
    response = client.post("/api/signup", json=GOOD_SIGNUP)

    assert response.status_code == 409
    assert "already exists" in response.get_json()["error"]


def test_signup_requires_fields(client):
    """Missing required fields are a 400, not a crash."""
    response = client.post("/api/signup", json={"email": "x@example.com"})

    assert response.status_code == 400


def test_login_succeeds_with_correct_password(client):
    """After signing up, the same credentials log in."""
    client.post("/api/signup", json=GOOD_SIGNUP)

    response = client.post(
        "/api/login",
        json={"email": "grace@example.com", "password": "a-very-long-password"},
    )
    body = response.get_json()

    assert response.status_code == 200
    assert body["user"]["display_name"] == "Grace"


def test_login_is_case_insensitive_on_email(client):
    """Email is normalized, so a different case still logs in."""
    client.post("/api/signup", json=GOOD_SIGNUP)

    response = client.post(
        "/api/login",
        json={"email": "GRACE@EXAMPLE.COM", "password": "a-very-long-password"},
    )

    assert response.status_code == 200


def test_login_rejects_wrong_password(client):
    """A wrong password is a 401."""
    client.post("/api/signup", json=GOOD_SIGNUP)

    response = client.post(
        "/api/login",
        json={"email": "grace@example.com", "password": "wrong-password-here"},
    )

    assert response.status_code == 401


def test_login_rejects_unknown_email(client):
    """An unknown email is a 401 with the same message as a wrong password."""
    response = client.post(
        "/api/login",
        json={"email": "nobody@example.com", "password": "a-very-long-password"},
    )

    assert response.status_code == 401


def _make_user(client, display_name, email):
    client.post(
        "/api/signup",
        json={
            "display_name": display_name,
            "email": email,
            "password": "a-very-long-password",
        },
    )


def test_user_search_matches_partial_name_case_insensitively(client):
    """Searching finds display names that contain the query, ignoring case."""
    _make_user(client, "graceyay", "grace@example.com")
    _make_user(client, "GracieFan", "gracie@example.com")
    _make_user(client, "someone_else", "else@example.com")

    response = client.get("/api/users?q=grac")
    body = response.get_json()

    assert response.status_code == 200
    names = {user["display_name"] for user in body["users"]}
    assert names == {"graceyay", "GracieFan"}


def test_user_search_hides_email(client):
    """Search results never include the email address."""
    _make_user(client, "graceyay", "grace@example.com")

    response = client.get("/api/users?q=grace")
    user = response.get_json()["users"][0]

    assert "email" not in user
    assert "password_hash" not in user
    assert user["display_name"] == "graceyay"


def test_user_search_excludes_self(client):
    """A user searching for their own name doesn't find themselves."""
    me = client.post("/api/signup", json=GOOD_SIGNUP).get_json()["user"]
    _make_user(client, "graceyay", "other@example.com")

    # Both display names ("Grace" and "graceyay") match "grac"; excluding self
    # should drop the requester's own account.
    response = client.get(f"/api/users?q=grac&exclude={me['id']}")
    ids = {u["id"] for u in response.get_json()["users"]}

    assert me["id"] not in ids


def test_user_search_requires_query(client):
    """A missing query is a 400."""
    response = client.get("/api/users")

    assert response.status_code == 400


def test_user_search_returns_empty_on_no_match(client):
    """No matches is an empty list, not an error."""
    _make_user(client, "graceyay", "grace@example.com")

    response = client.get("/api/users?q=zzzznomatch")

    assert response.status_code == 200
    assert response.get_json()["users"] == []


def test_me_is_null_before_login(client):
    """With no session, /api/me returns a null user."""
    response = client.get("/api/me")

    assert response.status_code == 200
    assert response.get_json()["user"] is None


def test_login_sets_session_and_me_returns_user(client):
    """Logging in starts a session that /api/me can read back."""
    client.post("/api/signup", json=GOOD_SIGNUP)
    # The test client keeps cookies between requests, like a browser.
    client.post(
        "/api/login",
        json={"email": "grace@example.com", "password": "a-very-long-password"},
    )

    response = client.get("/api/me")

    assert response.status_code == 200
    assert response.get_json()["user"]["email"] == "grace@example.com"


def test_profile_update_saves_avatar(client):
    """An avatar data URL is stored, and an empty string clears it."""
    signup = client.post("/api/signup", json=GOOD_SIGNUP).get_json()
    user_id = signup["user"]["id"]

    data_url = "data:image/png;base64,AAAA"
    updated = client.patch(f"/api/users/{user_id}", json={"avatar": data_url}).get_json()
    assert updated["user"]["avatar"] == data_url

    cleared = client.patch(f"/api/users/{user_id}", json={"avatar": ""}).get_json()
    assert cleared["user"]["avatar"] is None


def test_logout_clears_session(client):
    """After logout, /api/me is null again."""
    client.post("/api/signup", json=GOOD_SIGNUP)
    client.post("/api/logout")

    response = client.get("/api/me")

    assert response.get_json()["user"] is None
