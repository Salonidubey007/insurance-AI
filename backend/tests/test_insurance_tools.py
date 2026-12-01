import pytest

from app import csv_store
from app.services.fraud.fraud_detector import FraudDetector
from app.services.recommendation_confidence import RecommendationConfidenceService


@pytest.mark.asyncio
async def test_insurance_health_reuses_profile_and_hlv_outputs(client, test_user):
    profile = await client.post(
        "/api/users/profile",
        json={
            "age": 35,
            "annual_income": 1_200_000,
            "monthly_expenses": 40_000,
            "existing_life_cover": 1_000_000,
            "existing_health_cover": 500_000,
            "savings": 240_000,
            "existing_investments": 300_000,
            "spouse_count": 1,
        },
        headers=test_user["headers"],
    )
    assert profile.status_code == 200

    response = await client.get(
        "/api/insurance-health",
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    data = response.json()
    assert data["life_protection_score"] is not None
    assert data["health_protection_score"] == 50
    assert data["emergency_fund_score"] == 50
    assert data["retirement_score"] is None
    assert data["coverage_gaps"]["health"] == 500_000
    assert data["required_hlv"] == data["hlv_breakdown"]["total_requirement"]
    retirement = await client.get(
        "/api/insurance-health?retirement_gap=700000",
        headers=test_user["headers"],
    )
    assert retirement.status_code == 200
    assert retirement.json()["retirement_score"] == 30


def test_fraud_detector_is_deterministic_and_reports_rule_codes():
    message = {
        "message": (
            "Share your OTP immediately and transfer the premium to my personal UPI. "
            "Offer expires today."
        )
    }

    first = FraudDetector.analyze(message)
    second = FraudDetector.analyze(message)

    assert first == second
    assert first["risk_level"] == "High"
    assert {
        "otp_request", "direct_upi_request", "unverified_payment", "urgency_language",
    }.issubset(first["detected_indicators"])


def test_recommendation_confidence_averages_available_normalized_components():
    result = RecommendationConfidenceService.assess({
        "goal_alignment_score": 0.8,
        "profile_suitability_score": 0.8,
        "hlv_adequacy_score": None,
        "coverage_gap_score": None,
        "affordability_score": 0.8,
        "medical_alignment_score": None,
        "provider_quality_score": 0.8,
        "product_safety_score": 0.8,
    })

    assert result["recommendation_confidence"] == 0.8
    assert result["recommendation_confidence_label"] == "MEDIUM"
    assert len(result["recommendation_confidence_components"]) == 5


@pytest.mark.asyncio
async def test_fraud_check_persists_result_without_raw_message(client, test_user):
    response = await client.post(
        "/api/fraud/check",
        json={
            "message": (
                "Please share your OTP now and transfer payment to my personal UPI urgently."
            ),
        },
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    assert response.json()["risk_level"] == "High"
    checks = csv_store.list_fraud_checks(test_user["user"]["id"])
    assert checks[0]["check_type"] == "message_screen"
    assert "message" not in checks[0]


@pytest.mark.asyncio
async def test_policy_consistency_check_disclaims_issuer_verification(client, test_user):
    provider = csv_store.list_policies()[0]["provider"]
    response = await client.post(
        "/api/fraud/verify-policy",
        json={
            "policy_number": "POLICY12345",
            "provider": provider,
            "coverage": 1_000_000,
            "premium": 10_000,
            "description": (
                "This plan provides coverage benefits with eligibility rules, "
                "premium terms, and exclusions described in the policy wording."
            ),
        },
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    assert response.json()["status"] == "Verified"
    assert "not proof" in response.json()["verification_scope"]


@pytest.mark.asyncio
async def test_family_impact_compares_current_cover_with_hlv_target(client, test_user):
    profile = await client.post(
        "/api/users/profile",
        json={
            "age": 35,
            "annual_income": 1_200_000,
            "monthly_expenses": 40_000,
            "children_count": 2,
            "existing_life_cover": 1_000_000,
            "insurance_goals": "Life Insurance",
        },
        headers=test_user["headers"],
    )
    assert profile.status_code == 200

    response = await client.post(
        "/api/simulations/family-impact",
        json={},
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    data = response.json()
    assert data["scenario_a"]["coverage_gap"] > 0
    assert data["scenario_b"]["coverage_gap"] == 0
    assert data["scenario_b_source"] == "existing_hlv_target_not_a_policy_quote"
    assert csv_store.list_impact_simulations(test_user["user"]["id"])


@pytest.mark.asyncio
async def test_insurance_dna_report_downloads_pdf_and_versions_metadata(client, test_user):
    response = await client.get(
        "/api/reports/insurance-dna",
        headers=test_user["headers"],
    )
    second_response = await client.get(
        "/api/reports/insurance-dna",
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.content.startswith(b"%PDF")
    assert response.headers["x-report-version"] == "1"
    assert second_response.headers["x-report-version"] == "2"
    reports = csv_store.list_dna_reports(test_user["user"]["id"])
    assert [report["version"] for report in reports] == [2, 1]


@pytest.mark.asyncio
async def test_recommendation_request_persists_privacy_filtered_audit(client, test_user):
    profile = await client.post(
        "/api/users/profile",
        json={
            "age": 35,
            "annual_income": 1_200_000,
            "insurance_goals": "Family Protection",
        },
        headers=test_user["headers"],
    )
    assert profile.status_code == 200
    response = await client.post(
        "/api/recommendations",
        json={"top_k": 3},
        headers=test_user["headers"],
    )

    assert response.status_code == 200
    data = response.json()
    assert data["last_updated"] == data["generated_at"]
    assert data["assumptions_used"] == data["inflation_assumptions"]
    assert data["why_recommended"]
    assert "hashed_password" not in data["recommendations"][0]
    audit = csv_store.list_recommendation_audits(test_user["user"]["id"])[0]
    assert audit["final_ranked_policies"] == [
        item["policy_id"] for item in data["recommendations"]
    ]
    assert "hashed_password" not in audit["customer_profile_snapshot"]
    assert audit["confidence_score"] == data["confidence_score"]

