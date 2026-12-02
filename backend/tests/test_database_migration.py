import csv

import pytest

from app.db import store
from app.config import get_settings
from app.db.database import _make_engine, get_database_url
from app.db.store import initialize_store


def test_async_sqlite_url_is_normalized_for_sync_repository(monkeypatch):
    monkeypatch.setattr(
        get_settings(),
        "DATABASE_URL",
        "sqlite+aiosqlite:///./data/local/insureai.db",
    )

    assert get_database_url() == "sqlite:///./data/local/insureai.db"


def test_azure_requires_a_database_url(monkeypatch):
    monkeypatch.setenv("WEBSITE_SITE_NAME", "insureai-test")
    monkeypatch.setattr(get_settings(), "DATABASE_URL", None)

    with pytest.raises(RuntimeError, match="DATABASE_URL is required on Azure"):
        get_database_url()


def test_azure_rejects_sqlite_database_url(monkeypatch):
    monkeypatch.setenv("WEBSITE_SITE_NAME", "insureai-test")
    monkeypatch.setattr(
        get_settings(),
        "DATABASE_URL",
        "sqlite:///./data/local/insureai.db",
    )

    with pytest.raises(RuntimeError, match="requires DATABASE_URL to use Azure SQL"):
        get_database_url()


def test_sqlite_engine_creates_parent_directory_for_database_file(tmp_path):
    database_path = tmp_path / "nested" / "store" / "insureai.db"
    database_engine = _make_engine(f"sqlite:///{database_path.as_posix()}")

    try:
        assert database_path.parent.is_dir()
    finally:
        database_engine.dispose()


def _write_users_csv(path, rows):
    fields = [
        "id",
        "email",
        "hashed_password",
        "role",
        "is_active",
        "created_at",
    ]
    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


@pytest.mark.asyncio
async def test_legacy_csv_import_runs_once_and_preserves_source(client, tmp_path):
    legacy_dir = tmp_path / "legacy"
    legacy_dir.mkdir()
    users_file = legacy_dir / "users.csv"
    first_user = {
        "id": 40,
        "email": "Legacy.User@Example.com",
        "hashed_password": "hashed-value",
        "role": "user",
        "is_active": "true",
        "created_at": "2025-01-02T03:04:05+00:00",
    }
    _write_users_csv(users_file, [first_user])
    original_contents = users_file.read_text(encoding="utf-8")

    initialize_store(legacy_data_dir=legacy_dir)
    assert store.get_user_by_email("legacy.user@example.com")["id"] == 40
    assert users_file.read_text(encoding="utf-8") == original_contents

    second_user = {
        "id": 41,
        "email": "later@example.com",
        "hashed_password": "another-hash",
        "role": "user",
        "is_active": "true",
        "created_at": "2025-01-02T03:04:05+00:00",
    }
    _write_users_csv(users_file, [first_user, second_user])
    initialize_store(legacy_data_dir=legacy_dir)

    assert [user["email"] for user in store.list_users()] == [
        "legacy.user@example.com",
    ]


@pytest.mark.asyncio
async def test_legacy_csv_does_not_overwrite_a_nonempty_table(client, tmp_path):
    store.add_user({
        "email": "existing@example.com",
        "hashed_password": "existing-hash",
    })
    legacy_dir = tmp_path / "legacy"
    legacy_dir.mkdir()
    _write_users_csv(
        legacy_dir / "users.csv",
        [{
            "id": 55,
            "email": "legacy@example.com",
            "hashed_password": "legacy-hash",
            "role": "user",
            "is_active": "true",
            "created_at": "2025-01-02T03:04:05+00:00",
        }],
    )

    initialize_store(legacy_data_dir=legacy_dir)

    assert [user["email"] for user in store.list_users()] == [
        "existing@example.com",
    ]
