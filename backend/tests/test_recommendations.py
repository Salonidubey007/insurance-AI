"""Tests for the recommendation engine endpoint."""
import pytest
from app import csv_store


@pytest.mark.asyncio
async def test_recommendations_requires_auth(client):
    resp = await client.post("/api/recommendations", json={})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_recommendations_use_bundled_csv_catalogue(client, test_user):
    profile = await client.post(
        "/api/users/profile",
        json={"age": 35, "annual_income": 1_000_000, "insurance_goals": "Family Protection"},
        headers=test_user["headers"],
    )
    assert profile.status_code == 200
    resp = await client.post(
        "/api/recommendations",
        json={"top_k": 10},
        headers=test_user["headers"],
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "recommendations" in data
    assert "user_id" in data
    assert isinstance(data["recommendations"], list)
    assert data["recommendations"]
    assert data["recommendations"][0]["explanation"]
    first = data["recommendations"][0]
    assert first["final_score"] == first["content_score"]
    assert 0 <= first["final_score"] <= 1
    assert first["confidence_label"] in {
        "High Confidence", "Medium Confidence", "Low Confidence",
    }
    assert first["recommendation_confidence"] is not None
    assert first["recommendation_confidence_label"] in {"HIGH", "MEDIUM", "LOW"}
    assert data["confidence_score"] is not None
    assert set(data["factors_used"]) == set(first["score_breakdown"])
    assert sum(data["scoring_weights"].values()) == pytest.approx(1.0)
    assert "collaborative_score" not in first
    assert set(first["explanation_factors"]) == {
        "goal_alignment", "profile_suitability", "hlv_adequacy",
        "coverage_gap_closure", "affordability", "financial_resilience",
        "medical_alignment", "dependency_impact", "provider_quality",
        "product_safety",
    }
    assert first["affordability_band"]
    assert first["severity_label"]
    assert "Recommendation confidence" in first["explanation"]
    assert data["inflation_assumptions"]["living_inflation_rate"] == 0.06
    assert 0 <= first["overall_score"] <= 1
    assert set(first["score_breakdown"]) == set(data["scoring_weights"])
    assert set(first["score_breakdown"]) == {
        "goal_alignment", "profile_suitability", "hlv_adequacy",
        "coverage_gap_closure", "affordability", "financial_resilience",
        "medical_alignment", "dependency_impact", "provider_quality",
        "product_safety",
    }
    expected_score = round(sum(
        (first["score_breakdown"][key] or 0) * weight
        for key, weight in data["scoring_weights"].items()
    ), 4)
    assert first["final_score"] == pytest.approx(expected_score)
    assert all(
        value is None or 0.0 <= value <= 1.0
        for value in first["score_breakdown"].values()
    )
    assert csv_store.list_recommendation_audits(test_user["user"]["id"])


@pytest.mark.asyncio
async def test_recommendations_top_k_validation(client, test_user):
    resp = await client.post(
        "/api/recommendations",
        json={"top_k": 0},
        headers=test_user["headers"],
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_goal_classification_endpoint(client):
    resp = await client.post(
        "/api/recommendations/classify-goal",
        json={"goal": "I travel internationally every month"},
    )
    assert resp.status_code == 200
    assert resp.json() == {
        "category": "Travel Insurance",
        "subcategory": "Multi Trip",
        "confidence": 0.98,
    }


@pytest.mark.asyncio
async def test_profile_risk_and_home_needs_are_separate_advisory_endpoints(client, test_user):
    profile = await client.post(
        "/api/users/profile",
        json={
            "age": 52,
            "annual_income": 1_200_000,
            "insurance_goals": "Travel Protection",
            "diabetes": True,
            "smoker": True,
            "family_history": True,
            "occupation": "Mining",
        },
        headers=test_user["headers"],
    )
    assert profile.status_code == 200

    risk = await client.get("/api/risk/profile", headers=test_user["headers"])
    needs = await client.get("/api/advisors/home", headers=test_user["headers"])
    assert risk.status_code == 200
    assert risk.json()["level"] == "High Risk"
    assert risk.json()["factor_scores"]["disease_history"] >= 40
    assert needs.status_code == 200
    assert needs.json()["travel_insurance"] == "medium"
    assert set(needs.json()) == {
        "term_insurance", "health_insurance", "travel_insurance",
        "motor_insurance", "critical_illness",
    }


@pytest.mark.asyncio
async def test_chat_does_not_fall_back_to_unrelated_policies(client, test_user):
    response = await client.post(
        "/api/chat",
        json={"message": "I want vehicle protection"},
        headers=test_user["headers"],
    )
    assert response.status_code == 200
    assert all(
        item["category"] == "Motor Insurance"
        for item in response.json()["recommended_policies"]
    )

    unrelated = await client.post(
        "/api/chat",
        json={"message": "I need an insurance type not supported by this catalog"},
        headers=test_user["headers"],
    )
    assert unrelated.status_code == 200
    assert unrelated.json()["recommended_policies"] == []


@pytest.mark.asyncio
async def test_profile_update_and_recommendations(client, test_user):
    """Updating profile then fetching recommendations should work end-to-end."""
    profile_resp = await client.post(
        "/api/users/profile",
        json={
            "age": 32,
            "gender": "Male",
            "marital_status": "Married",
            "dependents": 2,
            "occupation": "Software Engineer",
            "annual_income": 1200000,
            "monthly_expenses": 45000,
            "monthly_emi": 10000,
            "savings": 300000,
            "city": "Pune",
            "risk_appetite": "Medium",
            "insurance_goals": "Health protection",
        },
        headers=test_user["headers"],
    )
    assert profile_resp.status_code == 200
    assert profile_resp.json()["savings"] == 300000

    rec_resp = await client.post(
        "/api/recommendations",
        json={"top_k": 5},
        headers=test_user["headers"],
    )
    assert rec_resp.status_code == 200


@pytest.mark.asyncio
async def test_business_profile_fields_are_saved_and_used(client, test_user):
    profile_resp = await client.post(
        "/api/users/profile",
        json={
            "user_type": "SME Customer",
            "industry_type": "Logistics",
            "annual_turnover": 25000000,
            "employee_count": 40,
            "business_assets": 7000000,
            "fleet_size": 5,
            "business_location": "Pune",
            "insurance_goals": "Business Protection",
        },
        headers=test_user["headers"],
    )
    assert profile_resp.status_code == 200
    profile = profile_resp.json()
    assert profile["industry_type"] == "Logistics"
    assert profile["annual_turnover"] == 25000000
    assert profile["employee_count"] == 40
    assert profile["business_assets"] == 7000000
    assert profile["fleet_size"] == 5
    assert profile["business_location"] == "Pune"

    response = await client.post(
        "/api/recommendations",
        json={"top_k": 10},
        headers=test_user["headers"],
    )
    assert response.status_code == 200
    assert response.json()["recommendations"]
    assert all(
        item["category"] in {
            "SME Insurance", "Corporate Insurance", "Health Insurance",
            "Motor Insurance", "Property Insurance",
        }
        for item in response.json()["recommendations"]
    )
