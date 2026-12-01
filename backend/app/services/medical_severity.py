import re
from typing import Any


class MedicalSeverityService:
    _conditions = {
        "Moderate": (
            ("diabetes",),
            ("hypertension", "high blood pressure"),
            ("asthma",),
        ),
        "High": (
            ("cardiac disease", "cardiac condition", "cardiac"),
            ("heart disease", "heart condition", "heart attack"),
        ),
        "Critical": (
            ("cancer",),
            ("kidney disease", "kidney failure"),
            ("renal failure", "renal disease"),
        ),
    }
    _scores = {"None reported": 0.50, "Moderate": 0.70, "High": 0.85, "Critical": 1.00}
    _priority = {"None reported": 0, "Moderate": 1, "High": 2, "Critical": 3}

    @classmethod
    def assess(cls, profile: dict[str, Any]) -> dict[str, Any]:
        text = re.sub(r"[^a-z0-9]+", " ", str(profile.get("medical_conditions") or "").casefold())
        detected: list[str] = []
        severity = "None reported"
        for label, groups in cls._conditions.items():
            for phrases in groups:
                for phrase in phrases:
                    normalized = re.sub(r"[^a-z0-9]+", " ", phrase.casefold())
                    if re.search(rf"\b{re.escape(normalized)}\b", text):
                        detected.append(phrase)
                        if cls._priority[label] > cls._priority[severity]:
                            severity = label
                        break

        if severity == "None reported":
            explanation = "No listed medical condition was provided in the profile."
            explanation_hindi = "प्रोफ़ाइल में सूचीबद्ध कोई चिकित्सा स्थिति नहीं दी गई है।"
        else:
            explanation = (
                f"Reported conditions matched the {severity.lower()} severity tier: "
                f"{', '.join(dict.fromkeys(detected))}. This is a screening signal, not a diagnosis or underwriting decision."
            )
            explanation_hindi = (
                f"बताई गई स्थितियाँ {severity} गंभीरता स्तर से मेल खाती हैं: "
                f"{', '.join(dict.fromkeys(detected))}। यह केवल प्रारंभिक संकेत है, निदान या बीमा-स्वीकृति निर्णय नहीं।"
            )

        return {
            "score": cls._scores[severity],
            "severity_label": severity,
            "conditions": list(dict.fromkeys(detected)),
            "medical_explanation": explanation,
            "medical_explanation_hindi": explanation_hindi,
        }
