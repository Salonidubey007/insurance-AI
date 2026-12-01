import pytest

from app.recommender import (
    SCORING_WEIGHTS,
    calculate_advanced_hlv,
    calculate_affordability_and_budget,
    compute_hlv_adequacy_score,
    recommend,
)
from app.services.affordability import AffordabilityService
from app.services.coverage_gap import CoverageGapService
from app.services.confidence_score import ConfidenceScoreService
from app.services.dependency_score import DependencyScoreService
from app.services.financial_resilience import FinancialResilienceService
from app.services.goal_classification import GoalClassificationService
from app.services.inflation import InflationService
from app.services.medical_severity import MedicalSeverityService
from app.services.provider_quality import ProviderQualityService


def test_inflation_projection_uses_compound_growth():
    service = InflationService(0.06, 0.08, 0.10)
    assert service.project_living_expense(1000, 2) == pytest.approx(1123.6)
    assert service.project_education_cost(1000, 2) == pytest.approx(1166.4)
    assert service.project_medical_cost(1000, 2) == pytest.approx(1210)


def test_hlv_includes_projected_education_and_all_required_components():
    result = calculate_advanced_hlv({
        "age": 60,
        "monthly_expenses": 10000,
        "outstanding_loans": 1_000_000,
        "children_count": 1,
        "location_tier": "Urban",
        "existing_life_cover": 100_000,
        "education_years": 0,
    })
    assert result["living_cost_corpus"] == 0
    assert result["education_corpus"] == 2_000_000
    assert result["loan_liability_corpus"] == 1_000_000
    assert result["emergency_corpus"] == pytest.approx(120_000)
    assert result["net_hlv"] == result["total_requirement"] - 100_000
    assert result["effective_living_cost_horizon_years"] == 0


def test_hlv_projection_caps_living_costs_at_25_years():
    result = calculate_advanced_hlv({
        "age": 20,
        "monthly_expenses": 10_000,
        "annual_income": 1_000_000,
        "location_tier": "Urban",
    })
    assert result["years_to_retirement"] > 25
    assert result["effective_living_cost_horizon_years"] == 25


@pytest.mark.parametrize(
    ("coverage", "expected"),
    [(1_000_000, 1.0), (750_000, 0.8), (500_000, 0.5), (499_999, 0.1)],
)
def test_hlv_adequacy_thresholds(coverage, expected):
    policy = {"category": "Life Insurance", "coverage": coverage}
    assert compute_hlv_adequacy_score(policy, 1_000_000) == expected


def test_non_life_hlv_adequacy_is_full_score():
    assert compute_hlv_adequacy_score(
        {"category": "Motor Insurance", "coverage": 100_000}, 2_000_000
    ) == 1.0


def test_coverage_gap_score_prioritizes_needed_life_cover():
    term = {"category": "Life Insurance", "subcategory": "Term Life", "coverage": 600}
    motor = {"category": "Motor Insurance", "subcategory": "Car Insurance", "coverage": 600}
    assert CoverageGapService.calculate(1000, 200) == 800
    assert CoverageGapService.calculate(1000, 1200) == 0
    assert CoverageGapService.score(800, term) == 0.75
    assert CoverageGapService.score(0, term) == 0.0
    assert CoverageGapService.score(800, motor) is None


def test_budget_affordability_and_estimated_budget_respect_available_amount():
    assert AffordabilityService.assess_budget(12000, 10000) == {
        "score": 83.33,
        "category": "Over budget",
        "premium_ratio": 1.2,
    }

    low_income = calculate_affordability_and_budget({
        "annual_income": 30000,
        "monthly_expenses": 3000,
    })
    missing_income = calculate_affordability_and_budget({})
    assert low_income["insurance_budget"] == 1500
    assert low_income["insurance_budget"] <= low_income["annual_income"]
    assert missing_income["insurance_budget"] == 0
    assert missing_income["disposable_surplus"] == 0


@pytest.mark.parametrize(
    ("goal", "category", "subcategory"),
    [
        ("I travel internationally every month", "Travel Insurance", "Multi Trip"),
        ("I own three cars", "Motor Insurance", "Motor Floater"),
        ("I want protection for my family", "Life Insurance", "Term Life"),
    ],
)
def test_goal_classification(goal, category, subcategory):
    result = GoalClassificationService().classify(goal)
    assert result.category == category
    assert result.subcategory == subcategory
    assert 0.8 <= result.confidence <= 1


def test_recommendations_filter_by_goal_and_use_normalized_content_score():
    policies = [
        {
            "id": 1, "policy_name": "Motor Cover", "provider": "Provider",
            "category": "Motor Insurance", "subcategory": "Car Insurance",
            "premium": 10000, "coverage": 500000, "claim_settlement_ratio": 98,
            "is_active": True,
        },
        {
            "id": 2, "policy_name": "Life Cover", "provider": "Provider",
            "category": "Life Insurance", "subcategory": "Term Life",
            "premium": 10000, "coverage": 5000000, "claim_settlement_ratio": 98,
            "is_active": True,
        },
    ]
    results = recommend(
        {"age": 35, "annual_income": 1_000_000, "insurance_goals": "Vehicle Protection"},
        policies,
    )
    assert [item.policy_id for item in results] == [1]
    assert results[0].final_score == results[0].content_score
    assert 0 <= results[0].final_score <= 1
    assert sum(SCORING_WEIGHTS.values()) == 1
    assert "coverage gap" in results[0].explanation.casefold()
    assert results[0].confidence_label in {
        "High Confidence", "Medium Confidence", "Low Confidence",
    }


@pytest.mark.parametrize(
    ("ratio", "expected_score", "expected_band"),
    [
        (0.02, 1.00, "Affordable"),
        (0.05, 0.90, "Comfortable"),
        (0.08, 0.75, "Manageable"),
        (0.10, 0.60, "Stretching"),
        (0.15, 0.40, "High Burden"),
        (0.151, 0.20, "Very High Burden"),
    ],
)
def test_income_based_affordability_bands(ratio, expected_score, expected_band):
    from app.recommender import compute_policy_affordability_score

    assert compute_policy_affordability_score(100_000, ratio * 100_000) == (
        expected_score, expected_band
    )


def test_financial_resilience_does_not_infer_savings_from_investments():
    result = FinancialResilienceService.assess({
        "annual_income": 1_200_000,
        "monthly_expenses": 50_000,
        "monthly_emi": 10_000,
        "existing_investments": 1_000_000,
    })
    assert result["score"] is not None
    assert result["savings_months"] is None
    assert "savings" not in result["breakdown"]


def test_financial_resilience_does_not_assume_missing_debt_is_zero():
    result = FinancialResilienceService.assess({
        "annual_income": 1_200_000,
        "monthly_expenses": 50_000,
    })
    assert "expenses" in result["breakdown"]
    assert "surplus" not in result["breakdown"]
    assert "debt" not in result["breakdown"]


@pytest.mark.parametrize(
    ("conditions", "label", "score"),
    [
        ("Diabetes", "Moderate", 0.70),
        ("Heart disease", "High", 0.85),
        ("Renal failure", "Critical", 1.00),
        ("No known condition", "None reported", 0.50),
    ],
)
def test_medical_severity_levels(conditions, label, score):
    result = MedicalSeverityService.assess({"medical_conditions": conditions})
    assert result["severity_label"] == label
    assert result["score"] == score


def test_provider_quality_preserves_zero_csr_and_marks_unknown_inputs():
    result = ProviderQualityService.assess({
        "claim_settlement_ratio": 0,
        "waiting_period_days": None,
    })
    assert result["provider_quality_score"] == 0.0
    assert result["provider_quality_breakdown"]["data_availability_score"] == 0.4
    missing = ProviderQualityService.assess({})
    assert missing["provider_quality_score"] is None
    assert missing["provider_quality_breakdown"]["data_availability_score"] == 0


def test_policy_risk_does_not_infer_zero_waiting_period_or_claim_rejections():
    from app.risk_engine import assess_policy_risk
    from app.schemas.risk import PolicyRiskRequest

    result = assess_policy_risk(
        {
            "id": 8,
            "policy_name": "Motor Cover",
            "provider": "Provider",
            "category": "Motor Insurance",
            "subcategory": "Car Insurance",
            "premium": 10_000,
            "coverage": 700_000,
            "claim_settlement_ratio": 90,
            "waiting_period_days": None,
        },
        PolicyRiskRequest(policy_id=8),
    )

    details = " ".join(factor.detail for factor in result.risk_factors)
    assert "waiting period" not in details.casefold()
    assert "claims may be rejected" not in details.casefold()
    assert "historical measure" not in details.casefold()
    assert "value for money" not in details.casefold()
    assert "methodology" in details.casefold()


def test_policy_risk_uses_subcategory_and_avoids_unsupported_csr_claims():
    from app.risk_engine import assess_policy_risk
    from app.schemas.risk import PolicyRiskRequest

    result = assess_policy_risk(
        {
            "id": 9,
            "policy_name": "Investment-linked Cover",
            "provider": "Provider",
            "category": "Life Insurance",
            "subcategory": "ULIP",
            "premium": 10_000,
            "coverage": 5_000_000,
            "claim_settlement_ratio": 98,
        },
        PolicyRiskRequest(policy_id=9),
    )

    factors = {factor.factor: factor for factor in result.risk_factors}
    assert "ulip Product Risk" in factors
    assert "claims" not in factors["ulip Product Risk"].detail.casefold()
    assert result.overall_score == 25


def test_dependency_score_uses_household_counts_without_double_counting():
    result = DependencyScoreService.score({
        "dependents": 3,
        "spouse_count": 1,
        "children_count": 2,
        "parent_dependents": 0,
    })
    assert result == {"total_dependents": 3, "dependency_score": 0.8}


def test_confidence_score_accounts_for_missing_provider_data():
    result = ConfidenceScoreService.assess(
        {"age": 30, "insurance_goals": "Family Protection"},
        goal_confidence=0.95,
        provider_data_availability=0,
    )
    assert 0 <= result["confidence_score"] <= 1
    assert result["confidence_label"] in {
        "High Confidence", "Medium Confidence", "Low Confidence",
    }
    assert result["confidence_breakdown"]["provider_data_availability"] == 0


def test_missing_insurer_reliability_data_does_not_receive_a_neutral_boost():
    policy = {
        "id": 3, "policy_name": "Motor Cover", "provider": "Provider",
        "category": "Motor Insurance", "subcategory": "Car Insurance",
        "premium": 10000, "coverage": 500000, "claim_settlement_ratio": None,
        "is_active": True,
    }
    results = recommend(
        {"age": 35, "annual_income": 1_000_000, "insurance_goals": "Vehicle Protection"},
        [policy],
    )
    assert results[0].insurer_reliability_score is None
    assert results[0].provider_quality_score is None


def test_hindi_explanation_localizes_goal_and_describes_reported_liabilities():
    policy = {
        "id": 4, "policy_name": "Health Cover", "provider": "Provider",
        "category": "Health Insurance", "subcategory": "Individual Health",
        "premium": 10000, "coverage": 500000, "claim_settlement_ratio": 98,
        "is_active": True,
    }
    results = recommend(
        {
            "age": 35,
            "annual_income": 1_000_000,
            "monthly_expenses": 30000,
            "outstanding_loans": 500000,
            "dependents": 2,
            "insurance_goals": "Health insurance for my family",
        },
        [policy],
    )
    explanation = results[0].explanation_hindi
    assert "स्वास्थ्य बीमा" in explanation
    assert "Health Insurance" not in explanation
    assert "₹500,000" in explanation
    assert "/माह" not in explanation


@pytest.mark.parametrize(
    ("profile", "level"),
    [
        ({"age": 28, "smoker": False, "diabetes": False, "family_history": False, "occupation": "Analyst"}, "Low Risk"),
        ({"age": 52, "diabetes": True, "smoker": True, "family_history": True, "occupation": "Mining"}, "High Risk"),
        ({"age": 61, "cancer_history": True}, "Critical Risk"),
    ],
)
def test_profile_risk_assessment_uses_declared_factors(profile, level):
    from app.services.profile_risk import ProfileRiskAssessmentService

    result = ProfileRiskAssessmentService.assess(profile)
    assert result["level"] == level
    assert result["score"] is not None
    assert 0 <= result["score"] <= 100


def test_policy_ranking_uses_exact_normalized_advisory_weights():
    from app.services.policy_ranking import PolicyRankingService, RANKING_WEIGHTS

    values = {
        "goal_alignment": 1.0,
        "profile_suitability": 0.8,
        "hlv_adequacy": 0.6,
        "coverage_gap_closure": 0.4,
        "affordability": 0.2,
        "financial_resilience": 0.9,
        "medical_alignment": 0.7,
        "dependency_impact": 0.5,
        "provider_quality": 0.3,
        "product_safety": 0.1,
    }
    assert RANKING_WEIGHTS == {
        "goal_alignment": 0.15,
        "profile_suitability": 0.15,
        "hlv_adequacy": 0.15,
        "coverage_gap_closure": 0.10,
        "affordability": 0.15,
        "financial_resilience": 0.05,
        "medical_alignment": 0.05,
        "dependency_impact": 0.05,
        "provider_quality": 0.10,
        "product_safety": 0.05,
    }
    assert sum(RANKING_WEIGHTS.values()) == pytest.approx(1.0)

    result = PolicyRankingService.score(**values)
    expected = sum(values[key] * weight for key, weight in RANKING_WEIGHTS.items())
    assert result["score"] == pytest.approx(expected)
    assert result["data_completeness"] == 1.0
    assert all(0.0 <= score <= 1.0 for score in result["breakdown"].values())


def test_policy_ranking_does_not_inflate_scores_when_data_is_missing():
    from app.services.policy_ranking import PolicyRankingService

    result = PolicyRankingService.score(
        goal_alignment=1.0,
        profile_suitability=None,
        hlv_adequacy=0.0,
        coverage_gap_closure=0.0,
        affordability=0.0,
        financial_resilience=0.0,
        medical_alignment=0.0,
        dependency_impact=0.0,
        provider_quality=0.0,
        product_safety=0.0,
    )
    assert result["score"] == pytest.approx(0.15)
    assert result["breakdown"]["profile_suitability"] is None
    assert result["data_completeness"] == pytest.approx(0.85)


def test_policy_ranking_clamps_components_and_final_score():
    from app.services.policy_ranking import PolicyRankingService

    result = PolicyRankingService.score(
        goal_alignment=2.0,
        profile_suitability=-1.0,
        hlv_adequacy=1.0,
        coverage_gap_closure=1.0,
        affordability=1.0,
        financial_resilience=1.0,
        medical_alignment=1.0,
        dependency_impact=1.0,
        provider_quality=1.0,
        product_safety=1.0,
    )
    assert result["breakdown"]["goal_alignment"] == 1.0
    assert result["breakdown"]["profile_suitability"] == 0.0
    assert 0.0 <= result["score"] <= 1.0
