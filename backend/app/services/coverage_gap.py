from typing import Any
from app.services.dependency_score import DependencyScoreService


class CoverageGapService:
    """Calculates uncovered life need and its policy-specific closure score."""

    @staticmethod
    def is_life_cover(policy: dict[str, Any]) -> bool:
        category = str(policy.get("category") or "").casefold()
        subcategory = str(policy.get("subcategory") or "").casefold()
        return category == "life insurance" or subcategory in {
            "term life", "whole life", "child plan", "ulip", "endowment plan",
        }

    @staticmethod
    def calculate(required_hlv: float, existing_life_cover: float) -> float:
        return max(0.0, required_hlv - existing_life_cover)

    @staticmethod
    def health_cover_target(profile: dict[str, Any]) -> float:
        return (
            1_000_000.0
            if DependencyScoreService.total_dependents(profile) > 0
            else 500_000.0
        )

    @staticmethod
    def score(
        coverage_gap: float,
        policy: dict[str, Any],
    ) -> float | None:
        if not CoverageGapService.is_life_cover(policy):
            return None
        if coverage_gap <= 0:
            return 0.0
        coverage = max(0.0, float(policy.get("coverage") or 0.0))
        return min(1.0, coverage / coverage_gap)
