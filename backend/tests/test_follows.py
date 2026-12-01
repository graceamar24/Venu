"""Tests for the artist-follow routes."""

SIGNUP = {
    "display_name": "Grace",
    "email": "grace@example.com",
    "password": "a-very-long-password",
}

ARTIST = {"id": "tm-artist-1", "name": "Blood Orange"}


def _make_user(client):
    return client.post("/api/signup", json=SIGNUP).get_json()["user"]["id"]


def test_follow_artist_and_list(client):
    """Following an artist stores it and it shows in the user's follow list."""
    user_id = _make_user(client)

    response = client.post(f"/api/users/{user_id}/follows", json={"artist": ARTIST})
    assert response.status_code == 201
    assert response.get_json()["artist"]["name"] == "Blood Orange"

    listed = client.get(f"/api/users/{user_id}/follows").get_json()
    assert listed["count"] == 1
    assert listed["artists"][0]["id"] == "tm-artist-1"


def test_follow_is_idempotent(client):
    """Following the same artist twice does not create a duplicate."""
    user_id = _make_user(client)
    client.post(f"/api/users/{user_id}/follows", json={"artist": ARTIST})
    client.post(f"/api/users/{user_id}/follows", json={"artist": ARTIST})

    listed = client.get(f"/api/users/{user_id}/follows").get_json()
    assert listed["count"] == 1


def test_follow_status_and_unfollow(client):
    """Follow status reflects reality, and unfollow removes it."""
    user_id = _make_user(client)
    client.post(f"/api/users/{user_id}/follows", json={"artist": ARTIST})

    status = client.get(f"/api/users/{user_id}/follows/tm-artist-1").get_json()
    assert status["following"] is True

    client.delete(f"/api/users/{user_id}/follows/tm-artist-1")

    after = client.get(f"/api/users/{user_id}/follows/tm-artist-1").get_json()
    assert after["following"] is False
    assert client.get(f"/api/users/{user_id}/follows").get_json()["count"] == 0


def test_follow_status_false_for_unknown_artist(client):
    """An artist never followed reports not-following, not an error."""
    user_id = _make_user(client)

    response = client.get(f"/api/users/{user_id}/follows/never-seen")

    assert response.status_code == 200
    assert response.get_json()["following"] is False
