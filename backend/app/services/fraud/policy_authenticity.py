"""Heuristic policy-detail consistency checks, not issuer verification."""

import re
from typing import Any


class PolicyAuthenticityService:
    @staticmethod
    def assess(
        policy_number: str,
        provider: str,
        coverage: float | None,
        premium: float | None,
        description: str,
        known_providers: set[str] | None = None,
    ) -> dict[str, Any]:
        checks: list[dict[str, Any]] = []
        score = 100

        def add_check(code: str, passed: bool, deduction: int) -> None:
            nonlocal score
            checks.append({"code": code, "passed": passed})
            if not passed:
                score -= deduction

        add_check("policy_number_present", bool(policy_number.strip()), 20)
        format_valid = bool(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9/-]{5,29}", policy_number.strip()))
        add_check("policy_number_format", format_valid, 20)
        add_check("provider_present", bool(provider.strip()), 15)
        add_check("coverage_positive", coverage is not None and coverage > 0, 15)
        add_check("premium_positive", premium is not None and premium > 0, 15)

        ratio = None
        if coverage is not None and premium is not None and coverage > 0 and premium > 0:
            ratio = premium / coverage
            ratio_plausible = 0.0001 <= ratio <= 0.5
        else:
            ratio_plausible = False
        add_check("coverage_premium_ratio_plausible", ratio_plausible, 20)

        description_text = description.strip()
        description_complete = (
            len(description_text) >= 60
            and sum(
                term in description_text.casefold()
                for term in ("coverage", "benefit", "exclusion", "eligibility", "premium", "term")
            ) >= 2
        )
        add_check("description_completeness", description_complete, 15)

        if known_providers:
            provider_listed = provider.casefold() in {
                name.casefold() for name in known_providers
            }
            add_check("provider_in_local_catalogue", provider_listed, 10)
        score = max(0, min(100, score))
        status = "Verified" if score >= 80 else "Needs Review" if score >= 50 else "Potential Fraud"
        return {
            "authenticity_score": score,
            "status": status,
            "checks": checks,
            "coverage_premium_ratio": round(ratio, 6) if ratio is not None else None,
            "verification_scope": (
                "A consistency screen only. No insurer, policy registry, or payment system "
                "was contacted; a Verified result is not proof of an issued policy."
            ),
        }
