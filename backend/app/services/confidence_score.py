from typing import Any


CONFIDENCE_WEIGHTS = {
    "goal_classification_confidence": 0.25,
    "profile_completeness": 0.25,
    "data_completeness": 0.30,
    "provider_data_availability": 0.20,
}


class ConfidenceScoreService:
    """Estimates confidence from goal, profile, input, and provider-data completeness."""

    @staticmethod
    def _present(value: Any) -> bool:
        return value is not None and (not isinstance(value, str) or bool(value.strip()))

    @classmethod
    def assess(
        cls,
        profile: dict[str, Any],
        goal_confidence: float,
        provider_data_availability: float,
    ) -> dict[str, Any]:
        is_business = profile.get("user_type") in {"Corporate Customer", "SME Customer"}
        profile_fields = (
            (
                "user_type", "industry_type", "annual_turnover", "employee_count",
                "business_assets", "fleet_size", "business_location", "insurance_goals",
            )
            if is_business
            else (
                "age", "user_type", "location_tier", "risk_appetite",
                "occupation", "marital_status", "insurance_goals",
            )
        )
        profile_complete = sum(cls._present(profile.get(key)) for key in profile_fields) / len(profile_fields)

        data_fields = (
            (
                "annual_turnover", "employee_count", "business_assets", "fleet_size",
                "existing_corporate_benefits", "existing_health_cover",
                "monthly_expenses", "insurance_goals",
            )
            if is_business
            else (
                "annual_income", "monthly_expenses", "monthly_emi", "savings",
                "outstanding_loans", "existing_life_cover", "existing_health_cover",
                "medical_conditions",
            )
        )
        data_complete = sum(cls._present(profile.get(key)) for key in data_fields) / len(data_fields)

        components = {
            "goal_classification_confidence": max(0.0, min(1.0, goal_confidence)),
            "profile_completeness": profile_complete,
            "data_completeness": data_complete,
            "provider_data_availability": max(0.0, min(1.0, provider_data_availability)),
        }
        confidence = sum(CONFIDENCE_WEIGHTS[key] * value for key, value in components.items())
        label = "High Confidence" if confidence >= 0.85 else (
            "Medium Confidence" if confidence >= 0.65 else "Low Confidence"
        )
        return {
            "confidence_score": round(confidence, 4),
            "confidence_label": label,
            "confidence_breakdown": components,
        }
