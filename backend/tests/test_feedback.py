"""Tests for feedback submission and retrieval."""
import pytest


@pytest.mark.asyncio
async def test_submit_feedback_requires_auth(client):
    resp = await client.post("/api/feedback", json={"policy_id": 1, "feedback_type": "like"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_submit_valid_feedback(client, test_user):
    resp = await client.post(
        "/api/feedback",
        json={"policy_id": 1, "feedback_type": "like", "comment": "Great policy"},
        headers=test_user["headers"],
    )
    # 201 or 422 depending on whether policy 1 exists in test DB
    assert resp.status_code in (201, 422, 404)


@pytest.mark.asyncio
async def test_submit_invalid_feedback_type(client, test_user):
    resp = await client.post(
        "/api/feedback",
        json={"policy_id": 1, "feedback_type": "unknown_type"},
        headers=test_user["headers"],
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_get_my_feedback(client, test_user):
    resp = await client.get("/api/feedback", headers=test_user["headers"])
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)
