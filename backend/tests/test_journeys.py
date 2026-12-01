import pytest
from app import csv_store


@pytest.mark.asyncio
async def test_health_journey_uses_selected_product_type_and_budget(client, test_user):
    response = await client.post(
        "/api/journeys/health",
        json={
            "coverage_type": "Family Floater",
            "adults": 2,
            "children": 2,
            "medical_conditions": ["Diabetes"],
            "annual_budget": 15000,
        },
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    data = response.json()
    assert data["recommendations"]
    assert all(
        item["category"] == "Health Insurance"
        and item["subcategory"] == "Family Floater"
        for item in data["recommendations"]
    )
    assert all(item["insurance_budget"] == 15000 for item in data["recommendations"])
    assert all(item["severity_label"] == "Moderate" for item in data["recommendations"])
    audits = csv_store.list_recommendation_audits(test_user["user"]["id"])
    assert audits[0]["final_ranked_policies"] == [
        item["policy_id"] for item in data["recommendations"]
    ]


@pytest.mark.asyncio
async def test_life_journey_filters_goal_and_uses_journey_finances(client, test_user):
    response = await client.post(
        "/api/journeys/life",
        json={
            "annual_income": 1_200_000,
            "dependents": 2,
            "outstanding_loans": 500_000,
            "future_goal": "Education",
            "existing_life_cover": 1_000_000,
        },
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    data = response.json()
    assert data["recommendations"]
    assert all(item["subcategory"] == "Child Plan" for item in data["recommendations"])
    assert all(item["required_hlv"] > 0 for item in data["recommendations"])


@pytest.mark.asyncio
async def test_journey_rejects_unrecognized_fields_and_mismatched_policy(client, test_user):
    unknown_field = await client.post(
        "/api/journeys/health",
        json={"unrelated_question": "not used"},
        headers=test_user["headers"],
    )
    assert unknown_field.status_code == 422

    mismatch = await client.post(
        "/api/journeys/health",
        json={"policy_id": 1},
        headers=test_user["headers"],
    )
    assert mismatch.status_code == 422


@pytest.mark.asyncio
async def test_life_estimator_uses_the_same_hlv_calculation(client, test_user):
    response = await client.post(
        "/api/recommendations/estimate/life",
        json={
            "age": 35,
            "annual_income": 1_200_000,
            "monthly_expenses": 40_000,
            "outstanding_loans": 500_000,
            "children_count": 2,
            "existing_life_cover": 1_000_000,
            "location_tier": "Urban",
        },
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    result = response.json()
    assert result["coverage_gap"] >= 0
    assert result["required_cover"] == result["hlv_breakdown"]["net_hlv"]
    assert result["coverage_gap"] == max(
        0,
        result["total_requirement"] - result["existing_cover"],
    )
