"""Income-based affordability scoring shared by policy suitability and ranking."""

from typing import Any


class AffordabilityService:
    @staticmethod
    def assess(annual_premium: float, annual_income: Any) -> dict[str, Any]:
        income = float(annual_income) if annual_income is not None else 0.0
        if income <= 0 or annual_premium < 0:
            return {
                "score": None,
                "category": "Insufficient Data",
                "premium_ratio": None,
            }

        ratio = annual_premium / income
        if ratio <= 0.02:
            score, category = 100, "Affordable"
        elif ratio <= 0.05:
            score, category = 90, "Comfortable"
        elif ratio <= 0.08:
            score, category = 75, "Manageable"
        elif ratio <= 0.10:
            score, category = 60, "Stretching"
        elif ratio <= 0.15:
            score, category = 40, "High Burden"
        else:
            score, category = 20, "Very High Burden"
        return {
            "score": float(score),
            "category": category,
            "premium_ratio": round(ratio, 4),
        }

    @staticmethod
    def assess_budget(annual_premium: float, annual_budget: Any) -> dict[str, Any]:
        budget = float(annual_budget) if annual_budget is not None else 0.0
        if budget <= 0 or annual_premium < 0:
            return {
                "score": None,
                "category": "Insufficient Data",
                "premium_ratio": None,
            }

        ratio = annual_premium / budget
        return {
            "score": round(min(100.0, 100.0 / max(1.0, ratio)), 2),
            "category": "Within budget" if ratio <= 1 else "Over budget",
            "premium_ratio": round(ratio, 4),
        }
