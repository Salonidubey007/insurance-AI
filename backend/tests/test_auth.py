"""Tests for authentication endpoints."""
import pytest
from app import csv_store
from app.config import get_settings
from app.services.email_otp import EmailOtpService
import app.services.email_otp as email_otp_module


@pytest.mark.asyncio
async def test_register_success(client):
    resp = await client.post(
        "/api/auth/register",
        json={"email": "new@insureai.com", "password": "Secure@123", "full_name": "New User"},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["email"] == "new@insureai.com"
    assert "id" in data
    assert "hashed_password" not in data


@pytest.mark.asyncio
async def test_register_persists_customer_profile_type(client):
    response = await client.post(
        "/api/auth/register",
        json={
            "email": "family@insureai.com",
            "password": "Secure@123",
            "user_type": "Family Customer",
        },
    )
    assert response.status_code == 201
    assert response.json()["user_type"] == "Family Customer"


@pytest.mark.asyncio
async def test_register_persists_password_hash_to_local_csv(client):
    await client.post(
        "/api/auth/register",
        json={"email": "saved@insureai.com", "password": "Secure@123"},
    )
    saved_user = csv_store.get_user_by_email("saved@insureai.com")
    assert saved_user is not None
    assert saved_user["hashed_password"] != "Secure@123"
    assert (csv_store.DATA_DIR / "users.csv").exists()


@pytest.mark.asyncio
async def test_register_duplicate_email(client, test_user):
    resp = await client.post(
        "/api/auth/register",
        json={"email": "test@insureai.com", "password": "Test@1234"},
    )
    assert resp.status_code == 400
    assert "already registered" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_login_success(client, test_user):
    resp = await client.post(
        "/api/auth/login",
        json={"email": "test@insureai.com", "password": "Test@1234"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_login_requests_email_otp_when_enabled(client, test_user, monkeypatch):
    monkeypatch.setattr(get_settings(), "EMAIL_OTP_REQUIRED", True)
    monkeypatch.setattr(EmailOtpService, "is_configured", staticmethod(lambda: True))
    sent_to = []

    async def send_code(email):
        sent_to.append(email)

    monkeypatch.setattr(EmailOtpService, "send_login_code", staticmethod(send_code))
    response = await client.post(
        "/api/auth/login",
        json={"email": "test@insureai.com", "password": "Test@1234"},
    )

    assert response.status_code == 200
    assert response.json()["otp_required"] is True
    assert sent_to == ["test@insureai.com"]


@pytest.mark.asyncio
async def test_login_otp_verification_issues_tokens(client, test_user, monkeypatch):
    monkeypatch.setattr(
        EmailOtpService,
        "verify_login_code",
        staticmethod(lambda email, code: email == "test@insureai.com" and code == "123456"),
    )

    response = await client.post(
        "/api/auth/verify-otp",
        json={"email": "test@insureai.com", "code": "123456"},
    )

    assert response.status_code == 200
    assert response.json()["access_token"]
    assert response.json()["refresh_token"]


@pytest.mark.asyncio
async def test_login_requires_smtp_configuration_when_otp_enabled(client, test_user, monkeypatch):
    monkeypatch.setattr(get_settings(), "EMAIL_OTP_REQUIRED", True)
    monkeypatch.setattr(EmailOtpService, "is_configured", staticmethod(lambda: False))

    response = await client.post(
        "/api/auth/login",
        json={"email": "test@insureai.com", "password": "Test@1234"},
    )

    assert response.status_code == 503
    assert "SMTP is not configured" in response.json()["detail"]


@pytest.mark.asyncio
async def test_email_otp_is_single_use(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.example.test")
    monkeypatch.setattr(settings, "SMTP_FROM", "signin@example.test")
    monkeypatch.setattr(settings, "SMTP_USERNAME", "")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "")
    monkeypatch.setattr(settings, "EMAIL_OTP_RESEND_INTERVAL_SECONDS", 0)
    monkeypatch.setattr(email_otp_module, "_CHALLENGES", {})
    monkeypatch.setattr(email_otp_module, "_REQUEST_TIMES", {})
    sent_codes = []

    def capture_email(email, code):
        sent_codes.append((email, code))

    monkeypatch.setattr(EmailOtpService, "_send_email", staticmethod(capture_email))
    await EmailOtpService.send_login_code("test@insureai.com")
    email, code = sent_codes[0]

    assert email == "test@insureai.com"
    assert len(code) == 6
    assert EmailOtpService.verify_login_code(email, code)
    assert not EmailOtpService.verify_login_code(email, code)


@pytest.mark.asyncio
async def test_email_otp_locks_after_maximum_failed_attempts(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.example.test")
    monkeypatch.setattr(settings, "SMTP_FROM", "signin@example.test")
    monkeypatch.setattr(settings, "SMTP_USERNAME", "")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "")
    monkeypatch.setattr(settings, "EMAIL_OTP_MAX_ATTEMPTS", 2)
    monkeypatch.setattr(settings, "EMAIL_OTP_RESEND_INTERVAL_SECONDS", 0)
    monkeypatch.setattr(email_otp_module, "_CHALLENGES", {})
    monkeypatch.setattr(email_otp_module, "_REQUEST_TIMES", {})
    sent_codes = []
    monkeypatch.setattr(
        EmailOtpService,
        "_send_email",
        staticmethod(lambda email, code: sent_codes.append(code)),
    )
    await EmailOtpService.send_login_code("test@insureai.com")
    code = sent_codes[0]
    invalid_code = f"{(int(code) + 1) % 1_000_000:06d}"

    assert not EmailOtpService.verify_login_code("test@insureai.com", invalid_code)
    assert not EmailOtpService.verify_login_code("test@insureai.com", invalid_code)
    assert not EmailOtpService.verify_login_code("test@insureai.com", code)


@pytest.mark.asyncio
async def test_login_wrong_password(client, test_user):
    resp = await client.post(
        "/api/auth/login",
        json={"email": "test@insureai.com", "password": "WrongPassword"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_get_me(client, test_user):
    resp = await client.get("/api/users/me", headers=test_user["headers"])
    assert resp.status_code == 200
    assert resp.json()["email"] == "test@insureai.com"


@pytest.mark.asyncio
async def test_profile_saves_country_and_state(client, test_user):
    response = await client.post(
        "/api/users/profile",
        json={"country": "India", "state": "Maharashtra", "city": "Pune"},
        headers=test_user["headers"],
    )
    assert response.status_code == 200
    assert response.json()["country"] == "India"
    assert response.json()["state"] == "Maharashtra"


@pytest.mark.asyncio
async def test_protected_without_token(client):
    resp = await client.get("/api/users/me")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "healthy"
