"""Category-level protection needs, kept separate from policy ranking."""

from typing import Any

from app.services.goal_classification import GoalClassificationService
from app.services.profile_risk import ProfileRiskAssessmentService
from app.recommender import calculate_advanced_hlv


class HomeAdvisorService:
    @staticmethod
    def assess(profile: dict[str, Any]) -> dict[str, str]:
        dependents = (
            int(profile.get("spouse_count") or 0)
            + int(profile.get("children_count") or 0)
            + int(profile.get("parent_dependents") or 0)
        )
        if not dependents:
            dependents = int(profile.get("dependents") or 0)

        existing_life = float(profile.get("existing_life_cover") or 0)
        required_life = calculate_advanced_hlv(profile)["total_requirement"]
        life_gap = max(0.0, required_life - existing_life)
        life_need = (
            "high" if dependents and (existing_life <= 0 or life_gap > 0)
            else "medium" if life_gap > 0
            else "low"
        )

        health_cover = profile.get("existing_health_cover")
        health_need = (
            "high" if health_cover is not None and float(health_cover) < 500_000
            else "medium" if health_cover is None or float(health_cover) < 1_000_000
            else "low"
        )
        classification = GoalClassificationService().classify(
            str(profile.get("insurance_goals") or ""), profile
        )
        travel_need = "medium" if classification.category == "Travel Insurance" else "low"
        motor_need = "medium" if profile.get("existing_motor_cover") else "low"

        risk = ProfileRiskAssessmentService.assess(profile)
        critical_illness_need = (
            "recommended"
            if risk["level"] in {"High Risk", "Critical Risk"}
            else "consider"
        )

        return {
            "term_insurance": life_need,
            "health_insurance": health_need,
            "travel_insurance": travel_need,
            "motor_insurance": motor_need,
            "critical_illness": critical_illness_need,
        }
