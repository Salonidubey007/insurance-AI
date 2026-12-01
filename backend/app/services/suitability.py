"""Explainable policy suitability from explicit profile and policy attributes."""

from typing import Any

from app.services.affordability import AffordabilityService


SUITABILITY_WEIGHTS = {
    "age_match": 0.20,
    "coverage_match": 0.20,
    "disease_match": 0.20,
    "income_match": 0.15,
    "family_match": 0.10,
    "affordability": 0.15,
}


class SuitabilityService:
    @classmethod
    def assess(
        cls,
        profile: dict[str, Any],
        policy: dict[str, Any],
        required_coverage: float | None,
        affordability: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        affordability = affordability or AffordabilityService.assess(
            float(policy.get("premium") or 0), profile.get("annual_income")
        )
        age = profile.get("age")
        minimum_age = policy.get("min_entry_age")
        maximum_age = policy.get("max_entry_age")
        age_score = None
        if age is not None and (minimum_age is not None or maximum_age is not None):
            age_score = 100.0 if (
                (minimum_age is None or age >= minimum_age)
                and (maximum_age is None or age <= maximum_age)
            ) else 0.0

        coverage = float(policy.get("coverage") or 0)
        coverage_score = None
        if required_coverage is not None and required_coverage > 0 and coverage > 0:
            coverage_score = min(100.0, coverage / required_coverage * 100.0)

        conditions = cls._conditions(profile)
        covered = cls._split(policy.get("covered_conditions"))
        exclusions = cls._split(policy.get("exclusions"))
        disease_score = None
        if not conditions:
            disease_score = 100.0
        elif covered or exclusions:
            not_excluded = [condition for condition in conditions if condition not in exclusions]
            matched = [condition for condition in conditions if condition in covered]
            disease_score = (
                100.0 * len(matched) / len(conditions)
                if covered
                else 100.0 * len(not_excluded) / len(conditions)
            )

        dependents = (
            int(profile.get("spouse_count") or 0)
            + int(profile.get("children_count") or 0)
            + int(profile.get("parent_dependents") or 0)
        )
        if dependents == 0:
            family_score = 100.0
        elif policy.get("family_coverage") is not None:
            family_score = 100.0 if policy["family_coverage"] else 40.0
        else:
            family_score = None

        income_score = affordability.get("score")
        values = {
            "age_match": age_score,
            "coverage_match": coverage_score,
            "disease_match": disease_score,
            "income_match": income_score,
            "family_match": family_score,
            "affordability": income_score,
        }
        available_weight = sum(
            SUITABILITY_WEIGHTS[key] for key, value in values.items() if value is not None
        )
        score = (
            sum(
                float(values[key]) * SUITABILITY_WEIGHTS[key]
                for key in values
                if values[key] is not None
            ) / available_weight
            if available_weight
            else None
        )
        return {
            "score": round(score, 2) if score is not None else None,
            "breakdown": {
                key: round(float(value), 2) if value is not None else None
                for key, value in values.items()
            },
            "data_completeness": round(available_weight, 2),
        }

    @classmethod
    def _conditions(cls, profile: dict[str, Any]) -> set[str]:
        fields = (
            "diabetes", "hypertension", "asthma", "heart_disease",
            "cancer_history", "kidney_disease", "stroke_history",
        )
        conditions = {name.replace("_", " ") for name in fields if profile.get(name) is True}
        notes = str(profile.get("medical_conditions") or "").casefold()
        conditions.update(name for name in fields if name.replace("_", " ") in notes)
        return conditions

    @staticmethod
    def _split(value: Any) -> set[str]:
        if not value:
            return set()
        return {part.strip().casefold() for part in str(value).replace(",", ";").split(";") if part.strip()}
