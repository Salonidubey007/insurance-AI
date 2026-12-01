"""Compares family financial scenarios under multiple insurance protection states."""

from typing import Any
from app.services.coverage_gap import CoverageGapService


class FamilyImpactService:
    @staticmethod
    def simulate(
        profile: dict[str, Any],
        recommendation: Any,
        scenario_b_total_coverage: float | None = None,
    ) -> dict[str, Any]:
        required = float(recommendation.required_hlv or 0)
        current = float(profile.get("existing_life_cover") or 0)
        recommended_coverage = (
            float(scenario_b_total_coverage)
            if scenario_b_total_coverage is not None
            else max(required, current)
        )
        hlv = recommendation.hlv_breakdown
        living_need = float(hlv.get("living_cost_corpus") or 0)
        education_need = float(hlv.get("education_corpus") or 0)
        loan_need = float(hlv.get("loan_liability_corpus") or 0)
        emergency_need = float(hlv.get("emergency_corpus") or 0)

        def build_scenario(name: str, total_cover: float) -> dict[str, Any]:
            gap = CoverageGapService.calculate(required, total_cover)
            # Allocate available coverage hierarchically: Loans -> Living -> Education -> Emergency
            remaining = total_cover
            loan_funded = min(remaining, loan_need)
            remaining -= loan_funded

            living_funded = min(remaining, living_need)
            remaining -= living_funded

            education_funded = min(remaining, education_need)
            remaining -= education_funded

            emergency_funded = min(remaining, emergency_need)

            security_pct = (
                round(max(0.0, min(100.0, (total_cover / required) * 100)), 1)
                if required > 0 else 100.0
            )

            return {
                "scenario_name": name,
                "total_coverage": round(total_cover, 2),
                "coverage_gap": round(gap, 2),
                "security_percentage": security_pct,
                "outstanding_loans": {
                    "total_liability": round(loan_need, 2),
                    "funded": round(loan_funded, 2),
                    "shortfall": round(max(0.0, loan_need - loan_funded), 2),
                    "is_protected": loan_funded >= loan_need,
                },
                "income_replacement": {
                    "total_need": round(living_need, 2),
                    "funded": round(living_funded, 2),
                    "shortfall": round(max(0.0, living_need - living_funded), 2),
                    "years_sustained": round((living_funded / living_need) * 20, 1) if living_need > 0 else 20.0,
                },
                "education_funding": {
                    "total_need": round(education_need, 2),
                    "funded": round(education_funded, 2),
                    "shortfall": round(max(0.0, education_need - education_funded), 2),
                    "is_secured": education_funded >= education_need,
                },
                "emergency_reserve": {
                    "total_need": round(emergency_need, 2),
                    "funded": round(emergency_funded, 2),
                    "shortfall": round(max(0.0, emergency_need - emergency_funded), 2),
                },
                "retirement_impact": (
                    "Fully Protected" if security_pct >= 90 else
                    "Moderate Risk - Retirement savings may be diluted to fund family obligations" if security_pct >= 50 else
                    "Severe Risk - Inadequate protection threatens entire retirement corpus"
                ),
            }

        scenario_1 = build_scenario("Current Coverage Only", current)
        scenario_2 = build_scenario("Recommended Protection Plan", recommended_coverage)
        scenario_3 = build_scenario("No Insurance", 0.0)

        return {
            "required_hlv": round(required, 2),
            "living_need": round(living_need, 2),
            "education_need": round(education_need, 2),
            "loan_need": round(loan_need, 2),
            "emergency_need": round(emergency_need, 2),
            "scenario_1": scenario_1,
            "scenario_2": scenario_2,
            "scenario_3": scenario_3,
            # Backwards compatibility for legacy views
            "scenario_a": scenario_1,
            "scenario_b": scenario_2,
            "scenario_b_source": (
                "custom_coverage"
                if scenario_b_total_coverage is not None
                else "recommended_target_hlv"
            ),
            "inflation_assumptions": recommendation.inflation_assumptions,
        }
