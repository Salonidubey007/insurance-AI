"""Shared fixtures for the CSV-backed API tests."""
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app import csv_store
from app.config import get_settings
from app.main import app


@pytest_asyncio.fixture
async def client(tmp_path, monkeypatch):
    monkeypatch.setattr(csv_store, "DATA_DIR", tmp_path / "local")
    monkeypatch.setattr(get_settings(), "EMAIL_OTP_REQUIRED", False)
    csv_store.initialize_store()
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as test_client:
        yield test_client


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
