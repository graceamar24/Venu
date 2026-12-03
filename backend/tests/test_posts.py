"""Tests for the event board (posts and replies)."""

SIGNUP = {
    "display_name": "Grace",
    "email": "grace@example.com",
    "password": "a-very-long-password",
}

EVENT = {"id": "tm-event-1", "name": "Big Show"}


def _make_user(client):
    return client.post("/api/signup", json=SIGNUP).get_json()["user"]["id"]


def test_create_and_list_post(client):
    """A created post is saved and comes back in the list with its author."""
    user_id = _make_user(client)

    response = client.post(
        "/api/events/tm-event-1/posts",
        json={"user_id": user_id, "body": "Anyone carpooling?", "event": EVENT},
    )
    assert response.status_code == 201
    post = response.get_json()["post"]
    assert post["body"] == "Anyone carpooling?"
    assert post["author"]["display_name"] == "Grace"
    assert post["created_at"] is not None

    listed = client.get("/api/events/tm-event-1/posts").get_json()
    assert listed["count"] == 1
    assert listed["posts"][0]["body"] == "Anyone carpooling?"


def test_reply_nests_under_parent(client):
    """A reply shows up nested under its parent post, not at top level."""
    user_id = _make_user(client)
    parent = client.post(
        "/api/events/tm-event-1/posts",
        json={"user_id": user_id, "body": "Meeting at gate A", "event": EVENT},
    ).get_json()["post"]

    client.post(
        "/api/events/tm-event-1/posts",
        json={"user_id": user_id, "body": "See you there", "parent_id": parent["id"], "event": EVENT},
    )

    listed = client.get("/api/events/tm-event-1/posts").get_json()
    assert listed["count"] == 1  # still one top-level post
    assert len(listed["posts"][0]["replies"]) == 1
    assert listed["posts"][0]["replies"][0]["body"] == "See you there"


def test_empty_body_rejected(client):
    """A blank post is a 400."""
    user_id = _make_user(client)
    response = client.post(
        "/api/events/tm-event-1/posts",
        json={"user_id": user_id, "body": "   ", "event": EVENT},
    )
    assert response.status_code == 400


def test_list_is_empty_for_unknown_event(client):
    """An event with no posts returns an empty list, not an error."""
    response = client.get("/api/events/never-posted/posts")
    assert response.status_code == 200
    assert response.get_json()["posts"] == []
