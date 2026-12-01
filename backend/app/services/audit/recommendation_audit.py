"""Persists a privacy-filtered snapshot of the existing recommendation response."""

from typing import Any

from app import csv_store


_PROFILE_FIELDS = (
    "age", "user_type", "location_tier", "dependents", "spouse_count",
    "children_count", "parent_dependents", "annual_income", "monthly_expenses",
    "monthly_emi", "outstanding_loans", "savings", "existing_investments",
    "existing_life_cover", "existing_health_cover", "insurance_goals",
    "industry_type", "annual_turnover", "employee_count", "business_assets",
    "fleet_size",
)


class RecommendationAuditService:
    @staticmethod
    def record(profile: dict[str, Any], recommendation: Any) -> dict[str, Any]:
        return RecommendationAuditService.record_scores(
            profile,
            recommendation.recommendations,
            recommendation.generated_at.isoformat(),
            recommendation.hlv_breakdown,
            {
                "life": recommendation.existing_life_gap,
                "health": recommendation.existing_health_gap,
            },
            recommendation.inflation_assumptions,
            recommendation.confidence_score,
        )

    @staticmethod
    def record_scores(
        profile: dict[str, Any],
        ranked: list[Any],
        timestamp: str,
        hlv_result: dict[str, Any] | None = None,
        coverage_gap_result: dict[str, Any] | None = None,
        inflation_assumptions: dict[str, Any] | None = None,
        confidence_score: float | None = None,
    ) -> dict[str, Any]:
        if hlv_result is None and ranked:
            first = ranked[0]
            hlv_result = {
                "required_hlv": first.required_hlv,
                "net_hlv": first.hlv_target,
            }
        if coverage_gap_result is None and ranked:
            first = ranked[0]
            coverage_gap_result = {"life": first.coverage_gap}
        if confidence_score is None:
            confidences = [
                item.recommendation_confidence
                for item in ranked
                if item.recommendation_confidence is not None
            ]
            confidence_score = (
                round(sum(confidences) / len(confidences), 4) if confidences else None
            )
        return csv_store.add_recommendation_audit(
            int(profile["id"]),
            {
                "timestamp": timestamp,
                "customer_profile_snapshot": {
                    key: profile.get(key) for key in _PROFILE_FIELDS
                },
                "hlv_result": hlv_result or {},
                "coverage_gap_result": coverage_gap_result or {},
                "inflation_assumptions": inflation_assumptions or {},
                "recommendation_scores": [
                    item.model_dump(mode="json") for item in ranked
                ],
                "final_ranked_policies": [item.policy_id for item in ranked],
                "confidence_score": confidence_score,
            },
        )
