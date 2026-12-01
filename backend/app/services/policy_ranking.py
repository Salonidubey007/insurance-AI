"""Fixed-weight ranking with transparent missing-data handling."""

from math import isfinite
from typing import Any


RANKING_WEIGHTS = {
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


class PolicyRankingService:
    """Applies the fixed advisory weights to normalized component scores."""

    @staticmethod
    def _normalize(value: float | None) -> float | None:
        if value is None:
            return None
        score = float(value)
        if not isfinite(score):
            return None
        return max(0.0, min(1.0, score))

    @staticmethod
    def score(
        goal_alignment: float | None,
        profile_suitability: float | None,
        hlv_adequacy: float | None,
        coverage_gap_closure: float | None,
        affordability: float | None,
        financial_resilience: float | None,
        medical_alignment: float | None,
        dependency_impact: float | None,
        provider_quality: float | None,
        product_safety: float | None,
    ) -> dict[str, Any]:
        values = {
            "goal_alignment": goal_alignment,
            "profile_suitability": profile_suitability,
            "hlv_adequacy": hlv_adequacy,
            "coverage_gap_closure": coverage_gap_closure,
            "affordability": affordability,
            "financial_resilience": financial_resilience,
            "medical_alignment": medical_alignment,
            "dependency_impact": dependency_impact,
            "provider_quality": provider_quality,
            "product_safety": product_safety,
        }
        normalized = {
            key: PolicyRankingService._normalize(value)
            for key, value in values.items()
        }
        available_weight = sum(
            RANKING_WEIGHTS[key] for key, value in normalized.items()
            if value is not None
        )
        # Keep the published weights fixed. Unknown inputs are shown as null and
        # contribute zero, so missing catalog/profile data cannot inflate a score.
        score = sum(
            (normalized[key] or 0.0) * weight
            for key, weight in RANKING_WEIGHTS.items()
        )
        return {
            "score": round(max(0.0, min(1.0, score)), 4),
            "breakdown": {
                key: round(value, 4) if value is not None else None
                for key, value in normalized.items()
            },
            "data_completeness": round(available_weight, 2),
        }
