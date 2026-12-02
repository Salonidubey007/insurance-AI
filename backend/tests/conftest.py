"""Shared fixtures for API tests backed by isolated temporary databases."""
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.config import get_settings
from app.db.database import configure_database, get_database_url
from app.db.store import initialize_store
from app.main import app


@pytest_asyncio.fixture
async def client(tmp_path, monkeypatch):
    database_path = tmp_path / "insureai-test.db"
    configure_database(f"sqlite:///{database_path.as_posix()}")
    monkeypatch.setattr(get_settings(), "EMAIL_OTP_REQUIRED", False)
    initialize_store(legacy_data_dir=tmp_path / "legacy")
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as test_client:
            yield test_client
    finally:
        configure_database(get_database_url())


@pytest_asyncio.fixture
async def test_user(client):
    payload = {
        "email": "test@insureai.com",
        "password": "Test@1234",
        "full_name": "Test User",
    }
    response = await client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    login_response = await client.post(
        "/api/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]
    return {
        "token": token,
        "user": response.json(),
        "headers": {"Authorization": f"Bearer {token}"},
    }
