"""Deterministic health and lifestyle risk assessment from declared profile data."""

from typing import Any


_WEIGHTS = {
    "age": 0.20,
    "disease_history": 0.30,
    "lifestyle": 0.25,
    "family_history": 0.15,
    "occupation": 0.10,
}

_CONDITION_SEVERITY = {
    "diabetes": 45,
    "hypertension": 45,
    "asthma": 40,
    "heart disease": 85,
    "cardiac disease": 85,
    "cancer": 100,
    "kidney disease": 100,
    "renal failure": 100,
    "stroke": 85,
}
_CONDITION_FIELDS = {
    "diabetes": "diabetes",
    "hypertension": "hypertension",
    "asthma": "asthma",
    "heart disease": "heart_disease",
    "cardiac disease": "heart_disease",
    "cancer": "cancer_history",
    "kidney disease": "kidney_disease",
    "renal failure": "kidney_disease",
    "stroke": "stroke_history",
}

_HIGH_RISK_OCCUPATION_TERMS = (
    "mining", "construction", "firefighter", "armed forces", "military",
    "offshore", "heavy machinery", "high voltage",
)


class ProfileRiskAssessmentService:
    """Calculates a 0-100 profile risk score and reports data completeness."""

    @classmethod
    def assess(cls, profile: dict[str, Any]) -> dict[str, Any]:
        scores: dict[str, float | None] = {
            "age": cls._age_score(profile.get("age")),
            "disease_history": cls._disease_score(profile),
            "lifestyle": cls._lifestyle_score(profile),
            "family_history": cls._boolean_score(profile.get("family_history"), 70),
            "occupation": cls._occupation_score(profile.get("occupation")),
        }
        available_weight = sum(
            _WEIGHTS[name] for name, value in scores.items() if value is not None
        )
        score = (
            sum(float(value) * _WEIGHTS[name] for name, value in scores.items() if value is not None)
            / available_weight
            if available_weight
            else None
        )
        level = cls._level(score)
        top_risks = [
            {"factor": name, "score": round(float(value), 1)}
            for name, value in scores.items()
            if value is not None and value >= 50
        ]
        top_risks.sort(key=lambda item: item["score"], reverse=True)

        return {
            "score": round(score, 1) if score is not None else None,
            "level": level,
            "top_risks": top_risks,
            "factor_scores": {
                name: round(float(value), 1) if value is not None else None
                for name, value in scores.items()
            },
            "data_completeness": round(available_weight, 2),
        }

    @staticmethod
    def _level(score: float | None) -> str:
        if score is None:
            return "Insufficient Data"
        if score <= 30:
            return "Low Risk"
        if score <= 60:
            return "Moderate Risk"
        if score <= 80:
            return "High Risk"
        return "Critical Risk"

    @staticmethod
    def _age_score(age: Any) -> float | None:
        if age is None:
            return None
        age = int(age)
        if age < 30:
            return 10
        if age < 40:
            return 25
        if age < 50:
            return 45
        if age < 60:
            return 70
        return 90

    @classmethod
    def _disease_score(cls, profile: dict[str, Any]) -> float | None:
        declared: list[float] = []
        for condition, risk in _CONDITION_SEVERITY.items():
            field = _CONDITION_FIELDS[condition]
            if profile.get(field) is True:
                declared.append(float(risk))

        notes = str(profile.get("medical_conditions") or "").casefold()
        for condition, risk in _CONDITION_SEVERITY.items():
            if condition in notes:
                declared.append(float(risk))

        structured_fields = (
            "diabetes", "hypertension", "asthma", "heart_disease",
            "cancer_history", "kidney_disease", "stroke_history",
        )
        explicitly_negative = any(profile.get(field) is False for field in structured_fields)
        if declared:
            return max(declared)
        if notes.strip() or explicitly_negative:
            return 10
        return None

    @classmethod
    def _lifestyle_score(cls, profile: dict[str, Any]) -> float | None:
        factors: list[float] = []
        bmi = profile.get("bmi")
        if bmi is not None:
            bmi = float(bmi)
            factors.append(75 if bmi < 18.5 or bmi >= 30 else 50 if bmi >= 25 else 10)
        smoker = profile.get("smoker")
        if smoker is not None:
            factors.append(80 if smoker else 10)
        alcohol_use = profile.get("alcohol_use")
        if alcohol_use is not None:
            factors.append(55 if alcohol_use else 10)
        return sum(factors) / len(factors) if factors else None

    @staticmethod
    def _boolean_score(value: Any, positive_score: float) -> float | None:
        if value is None:
            return None
        return positive_score if value else 10

    @staticmethod
    def _occupation_score(occupation: Any) -> float | None:
        if not occupation:
            return None
        normalized = str(occupation).casefold()
        if any(term in normalized for term in _HIGH_RISK_OCCUPATION_TERMS):
            return 75
        return 15
