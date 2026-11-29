import pytest
import time


@pytest.mark.parametrize(
    "method,url",
    [
        ("post", "/images/sign"),
        ("post", "/images/complete"),
        ("get", "/images"),
        ("delete", "/images/1"),
        ("get", "/images/search?query=dog"),
    ],
)
def test_requires_auth(client, method, url):
    assert getattr(client, method)(url).status_code == 401


def upload_image(client, headers, fake_storage, size=1000):
    r = client.post(
        "/images/sign",
        headers=headers,
        json={"content_type": "image/jpeg", "size": size},
    )
    key = r.json()["storage_key"]
    fake_storage.objects[key] = size
    return client.post("/images/complete", headers=headers, json={"storage_key": key})


def test_sign_returns_user_prefixed_key(client, make_user, fake_storage):
    headers = make_user()
    r = client.post(
        "/images/sign",
        headers=headers,
        json={"content_type": "image/jpeg", "size": 1000},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["upload_url"].startswith("https://fake/")
    assert body["storage_key"].endswith(".jpg")


def test_sign_unsupported_media(client, make_user, fake_storage):
    alice = make_user("alice")
    r = client.post(
        "/images/sign", headers=alice, json={"content_type": "image/gif", "size": 1000}
    )
    assert r.status_code == 415


def test_complete_other_users_key(client, make_user, fake_storage):
    alice = make_user("alice")
    bob = make_user("bob")

    alice_key = client.post(
        "/images/sign",
        headers=alice,
        json={
            "content_type": "image/jpeg",
            "size": 1000,
        },
    ).json()["storage_key"]

    bob_key = client.post(
        "/images/sign",
        headers=bob,
        json={
            "content_type": "image/jpeg",
            "size": 1000,
        },
    ).json()["storage_key"]
    fake_storage.objects[bob_key] = 1000

    r = client.post("/images/complete", headers=alice, json={"storage_key": bob_key})
    assert r.status_code == 403
    assert fake_storage.deleted == []
    assert client.get("/images", headers=alice).json() == []


def test_gallery_only_shows_own_images(client, make_user, fake_storage):
    alice = make_user("alice")
    bob = make_user("bob")

    upload_image(client, alice, fake_storage)

    assert len(client.get("/images", headers=alice).json()) == 1
    assert client.get("/images", headers=bob).json() == []


def test_delete_other_users_img(client, make_user, fake_storage):
    alice = make_user("alice")
    bob = make_user("bob")

    image_id = upload_image(client, alice, fake_storage).json()["id"]
    r = client.delete(f"/{image_id}", headers=bob)
    assert r.status_code == 404
    assert len(client.get("/images", headers=alice).json()) == 1


def test_invalid_size_img(client, make_user):
    alice = make_user("alice")
    r = client.post(
        "/images/sign",
        headers=alice,
        json={"content_type": "image/jpeg", "size": 11 * 1024 * 1024},
    )
    assert r.status_code == 413

    r = client.post(
        "/images/sign",
        headers=alice,
        json={"content_type": "image/jpeg", "size": 0},
    )
    assert r.status_code == 422


def test_complete_success(client, make_user, fake_storage, fake_queue):
    alice = make_user("alice")
    r = upload_image(client, alice, fake_storage)
    body = r.json()
    assert r.status_code == 201
    assert body["status"] == "pending"
    assert body["url"].startswith("https://fake/")

    gallery = client.get("/images", headers=alice).json()
    assert [img["id"] for img in gallery] == [body["id"]]

    assert len(fake_queue) == 1
    fn, args = fake_queue[0]
    assert fn == "app.jobs.process_image"
    assert args == (body["id"],)


def test_complete_no_object_in_storage(client, fake_storage, make_user):
    alice = make_user("alice")

    key = client.post(
        "/images/sign", headers=alice, json={"content_type": "image/jpeg", "size": 1001}
    ).json()["storage_key"]

    r = client.post("/images/complete", headers=alice, json={"storage_key": key})
    assert r.status_code == 400
    assert client.get("/images", headers=alice).json() == []


def test_complete_oversize_object(client, fake_storage, make_user):
    alice = make_user("alice")

    key = client.post(
        "/images/sign", headers=alice, json={"content_type": "image/jpeg", "size": 1001}
    ).json()["storage_key"]

    fake_storage.objects[key] = 11 * 1024 * 1024
    r = client.post("/images/complete", headers=alice, json={"storage_key": key})
    assert r.status_code == 413
    assert fake_storage.deleted[0] == key


def test_complete_key_already_used(client, fake_storage, make_user):
    alice = make_user("alice")

    key = client.post(
        "/images/sign", headers=alice, json={"content_type": "image/jpeg", "size": 1001}
    ).json()["storage_key"]
    fake_storage.objects[key] = 1000

    client.post("/images/complete", headers=alice, json={"storage_key": key})
    r = client.post("/images/complete", headers=alice, json={"storage_key": key})

    assert r.status_code == 409


@pytest.mark.parametrize(
    "bad_key",
    [
        "../../etc/passwd",
        "1/abc.jpg",  # too short
        f"1/{'a' * 32}.exe",  # extension not allowed
        f"{'a' * 32}.jpg",  # missing user id prefix
        f"1/{'A' * 32}.jpg",  # uppercase hex not allowed
        "",
    ],
)
def test_malformed_key(client, make_user, fake_storage, bad_key):
    alice = make_user("alice")
    r = client.post("/images/complete", headers=alice, json={"storage_key": bad_key})
    assert r.status_code == 422


def key_of(image_json):
    return image_json["url"].removeprefix("https://fake/")


def test_gallery_empty(client, make_user):
    alice = make_user("alice")
    assert client.get("/images", headers=alice).json() == []


def test_gallery_item_shape(client, make_user, fake_storage):
    alice = make_user("alice")
    upload_image(client, alice, fake_storage)

    item = client.get("/images", headers=alice).json()[0]
    assert set(item) == {"id", "status", "created_at", "url"}


def test_gallery_newest_first(client, make_user, fake_storage):
    alice = make_user("alice")
    first = upload_image(client, alice, fake_storage).json()["id"]
    time.sleep(1.1)
    second = upload_image(client, alice, fake_storage).json()["id"]

    ids = [img["id"] for img in client.get("/images", headers=alice).json()]
    assert ids == [second, first]


def test_delete_success(client, make_user, fake_storage):
    alice = make_user("alice")
    image = upload_image(client, alice, fake_storage).json()

    r = client.delete(f"/images/{image['id']}", headers=alice)

    assert r.status_code == 204
    assert client.get("/images", headers=alice).json() == []
    assert fake_storage.deleted == [key_of(image)]


def test_delete_twice(client, make_user, fake_storage):
    alice = make_user("alice")
    image_id = upload_image(client, alice, fake_storage).json()["id"]

    assert client.delete(f"/images/{image_id}", headers=alice).status_code == 204
    assert client.delete(f"/images/{image_id}", headers=alice).status_code == 404


def test_delete_nonexistent(client, make_user):
    alice = make_user("alice")
    assert client.delete("/images/9999", headers=alice).status_code == 404


def test_owner_can_delete_any_of_their_images(client, make_user, fake_storage):
    alice = make_user("alice")
    upload_image(client, alice, fake_storage)
    second = upload_image(client, alice, fake_storage).json()["id"]

    assert client.delete(f"/images/{second}", headers=alice).status_code == 204


def test_delete_other_users_image_with_colliding_ids(client, make_user, fake_storage):
    alice = make_user("alice")
    bob = make_user("bob")
    upload_image(client, alice, fake_storage)
    alice_second = upload_image(client, alice, fake_storage).json()["id"]

    r = client.delete(f"/images/{alice_second}", headers=bob)

    assert r.status_code == 404
    assert fake_storage.deleted == []
    assert len(client.get("/images", headers=alice).json()) == 2
