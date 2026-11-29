import io

import pytest
from PIL import Image as PILImage

from app.jobs import process_image
from app.models import Image, User


def png_bytes():
    buf = io.BytesIO()
    PILImage.new("RGB", (8, 8), "red").save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture
def db_for_jobs(monkeypatch, session_factory):
    monkeypatch.setattr("app.jobs.SessionLocal", session_factory)
    return session_factory


def make_image(session_factory):
    with session_factory() as db:
        user = User(username="alice", password_hash="x")
        db.add(user)
        db.flush()
        image = Image(user_id=user.id, storage_key=f"{user.id}/{'a' * 32}.jpg")
        db.add(image)
        db.commit()
        return image.id


def load(session_factory, image_id):
    with session_factory() as db:
        return db.get(Image, image_id)


def test_process_image_success(monkeypatch, db_for_jobs):
    image_id = make_image(db_for_jobs)
    monkeypatch.setattr("app.jobs.download_object", lambda key: png_bytes())
    monkeypatch.setattr("app.jobs.embed_image", lambda img: [0.1] * 512)

    process_image(image_id)

    image = load(db_for_jobs, image_id)
    assert image.status == "ready"
    assert len(image.embedding) == 512


def test_process_image_download_fails(monkeypatch, db_for_jobs):
    image_id = make_image(db_for_jobs)

    def boom(key):
        raise RuntimeError("storage down")

    monkeypatch.setattr("app.jobs.download_object", boom)

    with pytest.raises(RuntimeError):  # re-raised so RQ records the failure
        process_image(image_id)

    image = load(db_for_jobs, image_id)
    assert image.status == "failed"
    assert image.embedding is None


def test_process_image_corrupt_file(monkeypatch, db_for_jobs):
    image_id = make_image(db_for_jobs)
    monkeypatch.setattr("app.jobs.download_object", lambda key: b"not an image")

    with pytest.raises(Exception):
        process_image(image_id)

    assert load(db_for_jobs, image_id).status == "failed"


def test_process_image_model_fails(monkeypatch, db_for_jobs):
    image_id = make_image(db_for_jobs)
    monkeypatch.setattr("app.jobs.download_object", lambda key: png_bytes())

    def boom(img):
        raise RuntimeError("out of memory")

    monkeypatch.setattr("app.jobs.embed_image", boom)

    with pytest.raises(RuntimeError):
        process_image(image_id)

    assert load(db_for_jobs, image_id).status == "failed"


def test_process_image_missing_row(monkeypatch, db_for_jobs):
    def must_not_run(key):
        raise AssertionError("should not download for a deleted image")

    monkeypatch.setattr("app.jobs.download_object", must_not_run)

    process_image(9999)  # returns quietly
