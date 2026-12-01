"""Suitability confidence derived from the existing normalized recommendation scores."""

from typing import Any


class RecommendationConfidenceService:
    COMPONENTS = (
        "goal_alignment_score",
        "profile_suitability_score",
        "hlv_adequacy_score",
        "coverage_gap_score",
        "affordability_score",
        "medical_alignment_score",
        "provider_quality_score",
        "product_safety_score",
    )
    WEIGHTS = dict.fromkeys(COMPONENTS, 1 / len(COMPONENTS))

    @classmethod
    def assess(cls, scores: dict[str, Any]) -> dict[str, Any]:
        available = {
            name: max(0.0, min(1.0, float(scores[name])))
            for name in cls.COMPONENTS
            if scores.get(name) is not None
        }
        score = sum(available.values()) / len(available) if available else None
        label = (
            "LOW" if score is None or score < 0.65 else
            "MEDIUM" if score < 0.85 else
            "HIGH"
        )
        return {
            "recommendation_confidence": round(score, 4) if score is not None else None,
            "recommendation_confidence_label": label,
            "recommendation_confidence_components": available,
        }
