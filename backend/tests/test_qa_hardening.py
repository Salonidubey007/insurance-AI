"""Focused defensive regression tests for authentication and advisory boundaries."""
import asyncio
import math
from datetime import timedelta

import pytest

from app.db import store
from app.utils.security import create_access_token, create_refresh_token


@pytest.mark.asyncio
async def test_health_endpoint_is_available_without_authentication(client):
    response = await client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


@pytest.mark.asyncio
async def test_registration_accepts_unicode_long_names_without_exposing_hash(client):
    name = "सालोनी Ω " + ("QA " * 170)
    response = await client.post(
        "/api/auth/register",
        json={
            "email": "unicode.qa@example.com",
            "password": "Secure@123",
            "full_name": name,
        },
    )

    assert response.status_code == 201
    assert response.json()["full_name"] == name
    assert "hashed_password" not in response.json()

    saved_user = store.get_user_by_email("unicode.qa@example.com")
    assert saved_user is not None
    assert saved_user["full_name"] == name
    assert saved_user["hashed_password"] != "Secure@123"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "payload",
    [
        {"email": "not-an-email", "password": "Secure@123"},
        {"email": "valid@example.com", "password": "short"},
        {"email": "", "password": "Secure@123"},
        {"password": "Secure@123"},
    ],
)
async def test_registration_rejects_invalid_or_missing_fields(client, payload):
    response = await client.post("/api/auth/register", json=payload)

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_registration_rejects_case_insensitive_duplicate_email(client):
    first = await client.post(
        "/api/auth/register",
        json={"email": "Duplicate@example.com", "password": "Secure@123"},
    )
    duplicate = await client.post(
        "/api/auth/register",
        json={"email": "duplicate@example.com", "password": "Secure@123"},
    )

    assert first.status_code == 201
    assert duplicate.status_code == 400
    assert len(store.list_users()) == 1


@pytest.mark.asyncio
async def test_simultaneous_duplicate_registrations_create_one_record(client):
    payload = {
        "email": "concurrent@example.com",
        "password": "Secure@123",
        "full_name": "Concurrent QA",
    }

    responses = await asyncio.gather(*[
        client.post("/api/auth/register", json=payload)
        for _ in range(8)
    ])

    assert [response.status_code for response in responses].count(201) == 1
    assert [response.status_code for response in responses].count(400) == 7
    assert len([
        user for user in store.list_users()
        if user["email"] == "concurrent@example.com"
    ]) == 1


@pytest.mark.asyncio
async def test_registration_persists_in_database_without_writing_csv(client, tmp_path):
    response = await client.post(
        "/api/auth/register",
        json={"email": "after-empty-file@example.com", "password": "Secure@123"},
    )

    assert response.status_code == 201
    saved_user = store.get_user_by_email("after-empty-file@example.com")
    assert saved_user is not None
    assert len(store.list_users()) == 1
    assert not (tmp_path / "legacy" / "users.csv").exists()


@pytest.mark.asyncio
async def test_login_rejects_wrong_password(client, test_user):
    response = await client.post(
        "/api/auth/login",
        json={"email": "test@insureai.com", "password": "Wrong@1234"},
    )

    assert response.status_code == 401


@pytest.mark.asyncio
@pytest.mark.parametrize("token_kind", ["missing", "malformed", "expired"])
async def test_protected_endpoint_rejects_missing_malformed_and_expired_tokens(
    client, test_user, token_kind
):
    headers = dict(test_user["headers"])
    if token_kind == "missing":
        headers = {}
    elif token_kind == "malformed":
        headers = {"Authorization": "Bearer not-a-valid-token"}
    else:
        expired = create_access_token(
            {
                "sub": str(test_user["user"]["id"]),
                "email": test_user["user"]["email"],
                "role": "user",
            },
            expires_delta=timedelta(seconds=-1),
        )
        headers = {"Authorization": f"Bearer {expired}"}

    response = await client.get("/api/users/me", headers=headers)

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_refresh_token_cannot_authenticate_protected_endpoints(client, test_user):
    refresh = create_refresh_token({
        "sub": str(test_user["user"]["id"]),
        "email": test_user["user"]["email"],
        "role": "user",
    })

    response = await client.get(
        "/api/users/me",
        headers={"Authorization": f"Bearer {refresh}"},
    )

    assert response.status_code == 401


@pytest.mark.asyncio
@pytest.mark.parametrize("age", [-1, 0, 1, 121, 130, 999])
async def test_profile_rejects_out_of_range_ages(client, test_user, age):
    response = await client.post(
        "/api/users/profile",
        json={"age": age},
        headers=test_user["headers"],
    )

    assert response.status_code == 422


@pytest.mark.asyncio
@pytest.mark.parametrize("bmi", [0, 5, 9, 81, 100])
async def test_profile_rejects_out_of_range_bmi(client, test_user, bmi):
    response = await client.post(
        "/api/users/profile",
        json={"bmi": bmi},
        headers=test_user["headers"],
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_profile_accepts_declared_age_and_bmi_boundaries(client, test_user):
    for age, bmi in ((18, 10), (100, 80)):
        response = await client.post(
            "/api/users/profile",
            json={"age": age, "bmi": bmi},
            headers=test_user["headers"],
        )

        assert response.status_code == 200
        assert response.json()["age"] == age
        assert response.json()["bmi"] == bmi


@pytest.mark.asyncio
async def test_profile_risk_score_and_level_remain_within_contract(client, test_user):
    updated = await client.post(
        "/api/users/profile",
        json={
            "age": 99,
            "annual_income": 0,
            "dependents": 10,
            "diabetes": True,
            "heart_disease": True,
            "smoker": True,
            "family_history": True,
            "occupation": "Mining",
        },
        headers=test_user["headers"],
    )
    assert updated.status_code == 200

    response = await client.get("/api/risk/profile", headers=test_user["headers"])

    assert response.status_code == 200
    result = response.json()
    assert result["score"] is not None
    assert 0 <= result["score"] <= 100
    assert result["level"] == "Critical Risk"
    assert all(
        value is None or 0 <= value <= 100
        for value in result["factor_scores"].values()
    )


@pytest.mark.asyncio
async def test_recommendations_are_deterministic_and_scores_are_finite(client, test_user):
    profile = await client.post(
        "/api/users/profile",
        json={
            "age": 35,
            "annual_income": 1_000_000,
            "insurance_goals": "Family Protection",
        },
        headers=test_user["headers"],
    )
    assert profile.status_code == 200

    first = await client.post(
        "/api/recommendations",
        json={"top_k": 5},
        headers=test_user["headers"],
    )
    second = await client.post(
        "/api/recommendations",
        json={"top_k": 5},
        headers=test_user["headers"],
    )

    assert first.status_code == second.status_code == 200
    first_items = first.json()["recommendations"]
    second_items = second.json()["recommendations"]
    assert [
        (item["policy_id"], item["final_score"])
        for item in first_items
    ] == [
        (item["policy_id"], item["final_score"])
        for item in second_items
    ]

    for item in first_items:
        for field in ("content_score", "final_score", "overall_score", "policy_risk_score"):
            assert math.isfinite(item[field])
            assert 0 <= item[field] <= 1
        for value in item["score_breakdown"].values():
            assert value is None or (
                math.isfinite(value) and 0 <= value <= 1
            )


@pytest.mark.asyncio
async def test_high_annual_premium_is_classified_as_very_high_burden(client, test_user):
    profile = await client.post(
        "/api/users/profile",
        json={"annual_income": 240_000},
        headers=test_user["headers"],
    )
    assert profile.status_code == 200
    policy = store.add_policy({
        "policy_name": "High Premium QA Policy",
        "provider": "QA Provider",
        "category": "Health Insurance",
        "premium": 1_200_000,
        "coverage": 5_000_000,
    })

    response = await client.get(
        f"/api/risk/affordability/{policy['id']}",
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    assert response.json()["category"] == "Very High Burden"
    assert response.json()["score"] == 20


@pytest.mark.asyncio
@pytest.mark.parametrize("policy_ids", [[], [1], [1, 2, 3, 4, 5]])
async def test_comparison_rejects_policy_counts_outside_supported_range(
    client, test_user, policy_ids
):
    response = await client.post(
        "/api/compare",
        json={"policy_ids": policy_ids},
        headers=test_user["headers"],
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_comparison_values_match_csv_catalogue(client, test_user):
    first = store.add_policy({
        "policy_name": "Catalogue Plan A",
        "provider": "QA Provider",
        "category": "Health Insurance",
        "premium": 12_345,
        "coverage": 1_234_567,
    })
    second = store.add_policy({
        "policy_name": "Catalogue Plan B",
        "provider": "QA Provider",
        "category": "Health Insurance",
        "premium": 23_456,
        "coverage": 2_345_678,
    })

    response = await client.post(
        "/api/compare",
        json={"policy_ids": [first["id"], second["id"]]},
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    compared = {item["id"]: item for item in response.json()["policies"]}
    for source in (first, second):
        assert compared[source["id"]]["premium"] == source["premium"]
        assert compared[source["id"]]["coverage"] == source["coverage"]
