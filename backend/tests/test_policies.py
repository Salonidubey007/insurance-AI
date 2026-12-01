"""Tests for policy CRUD endpoints."""
import pytest


SAMPLE_POLICY = {
    "policy_name": "Health Protect Plus",
    "provider": "ABC Insurance",
    "category": "Health",
    "premium": 12000,
    "coverage": 1000000,
    "claim_settlement_ratio": 97.5,
    "waiting_period_days": 30,
    "benefits": "Cashless hospitalisation, No-claim bonus",
    "eligibility_criteria": "Age 18-65",
    "description": "Comprehensive health cover for individuals and families.",
}


@pytest.mark.asyncio
async def test_list_policies_requires_auth(client):
    resp = await client.get("/api/policies")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_list_policies(client, test_user):
    resp = await client.get("/api/policies", headers=test_user["headers"])
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


@pytest.mark.asyncio
async def test_get_nonexistent_policy(client, test_user):
    resp = await client.get("/api/policies/999999", headers=test_user["headers"])
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_search_policies(client, test_user):
    resp = await client.get(
        "/api/search",
        params={"query": "health insurance family", "top_k": 5},
        headers=test_user["headers"],
    )
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)
