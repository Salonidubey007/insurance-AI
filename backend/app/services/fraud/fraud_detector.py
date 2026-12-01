"""Deterministic scam-signal checks; this is not an identity or insurer verification."""

import re
from typing import Any


_RULES: tuple[tuple[str, int, tuple[str, ...]], ...] = (
    ("otp_request", 40, (
        r"\b(?:share|send|tell|provide|forward|give|confirm|verify)\b.{0,45}\b(?:otp|one[- ]time password|verification code)\b",
        r"\b(?:otp|verification code)\b.{0,25}\b(?:share|send|tell|provide)\b",
    )),
    ("direct_upi_request", 25, (
        r"\b(?:pay|send|transfer)\b.{0,40}\b(?:upi|qr code|vpa)\b",
        r"\b(?:upi|qr code|vpa)\b.{0,40}\b(?:pay|send|transfer)\b",
    )),
    ("unverified_payment", 20, (
        r"\b(?:personal|agent|individual)\s+(?:upi|account|wallet)\b",
        r"\b(?:processing|release|verification)\s+fee\b",
        r"\bpay\s+(?:the\s+)?agent\b",
    )),
    ("guaranteed_returns", 20, (
        r"\bguaranteed?\s+(?:returns?|profit|bonus|income)\b",
        r"\b(?:risk[- ]free|assured)\s+(?:returns?|profit|income)\b",
    )),
    ("urgency_language", 15, (
        r"\b(?:act now|immediately|urgent|last chance|offer expires|within \d+ hours?|today only|policy will be cancelled)\b",
    )),
    ("suspicious_claim", 25, (
        r"\b(?:release|unlock|approve)\b.{0,45}\b(?:claim|claim amount|settlement)\b",
        r"\b(?:claim|settlement)\b.{0,45}\b(?:release fee|advance fee|processing fee|tax payment)\b",
    )),
)

_SAFETY_BY_INDICATOR = {
    "otp_request": "never_share_otp",
    "direct_upi_request": "verify_payment_destination",
    "unverified_payment": "pay_only_official_channels",
    "guaranteed_returns": "verify_product_and_returns",
    "urgency_language": "pause_and_verify",
    "suspicious_claim": "verify_claim_with_insurer",
}


class FraudDetector:
    @classmethod
    def analyze(cls, fields: dict[str, Any]) -> dict[str, Any]:
        text = " ".join(
            str(value)
            for value in fields.values()
            if value is not None and str(value).strip()
        ).casefold()
        indicators = []
        score = 0
        for code, weight, patterns in _RULES:
            if any(re.search(pattern, text, flags=re.IGNORECASE) for pattern in patterns):
                indicators.append(code)
                score += weight
        score = min(100, score)
        return {
            "risk_score": score,
            "risk_level": "High" if score >= 60 else "Medium" if score >= 30 else "Low",
            "detected_indicators": indicators,
            "safety_recommendations": list(dict.fromkeys(
                _SAFETY_BY_INDICATOR[code] for code in indicators
            )) or ["contact_insurer_using_official_details"],
            "assessment_scope": (
                "Rule-based screening of supplied text only; it does not verify identities, "
                "payments, policies, or claim status."
            ),
        }
