from dataclasses import asdict, dataclass
from typing import Any


@dataclass(frozen=True)
class GoalClassification:
    category: str | None
    subcategory: str | None
    confidence: float


class GoalClassificationService:
    """Maps an expressed need to a catalog category and product subcategory."""

    _rules = (
        (("internationally every month", "monthly international", "frequent travel", "multiple trips", "multi trip"),
         "Travel Insurance", "Multi Trip", 0.98),
        (("travel", "trip", "holiday", "journey", "flight"),
         "Travel Insurance", "Single Trip", 0.90),
        (("three cars", "multiple cars", "several cars", "fleet", "more than one car"),
         "Motor Insurance", "Motor Floater", 0.96),
        (("vehicle", "car", "bike", "motor", "two wheeler", "automobile"),
         "Motor Insurance", "Car Insurance", 0.90),
        (("family protection", "protect my family", "protection for my family", "life cover", "income replacement"),
         "Life Insurance", "Term Life", 0.95),
        (("health", "medical", "hospital", "health protection", "medical expenses"),
         "Health Insurance", "Individual Health", 0.92),
        (("business", "company", "enterprise", "commercial", "corporate"),
         "SME Insurance", None, 0.82),
        (("retirement", "pension", "retire"),
         "Life Insurance", "Retirement Plan", 0.90),
        (("education", "child", "children", "college"),
         "Life Insurance", "Child Plan", 0.88),
        (("wealth", "investment", "savings", "tax saving"),
         "Life Insurance", "ULIP", 0.82),
    )

    def classify(self, goal: str | None, profile: dict[str, Any] | None = None) -> GoalClassification:
        text = (goal or "").casefold()
        for phrases, category, subcategory, confidence in self._rules:
            if any(phrase in text for phrase in phrases):
                if category == "SME Insurance" and (profile or {}).get("user_type") == "Corporate Customer":
                    category = "Corporate Insurance"
                if "travel" in text and any(token in text for token in ("every month", "monthly", "frequent", "multi")):
                    return GoalClassification("Travel Insurance", "Multi Trip", 0.98)
                return GoalClassification(category, subcategory, confidence)
        if (profile or {}).get("user_type") == "SME Customer":
            return GoalClassification("SME Insurance", None, 0.65)
        if (profile or {}).get("user_type") == "Corporate Customer":
            return GoalClassification("Corporate Insurance", None, 0.65)
        return GoalClassification(None, None, 0.0)

    def classify_dict(self, goal: str | None, profile: dict[str, Any] | None = None) -> dict[str, Any]:
        return asdict(self.classify(goal, profile))
