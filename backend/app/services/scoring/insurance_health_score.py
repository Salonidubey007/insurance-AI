"""Combines existing cover, health, and HLV outputs into a transparent readiness score."""

from typing import Any
from app.services.dependency_score import DependencyScoreService


class InsuranceHealthScoreService:
    @staticmethod
    def _ratio_score(covered: Any, required: Any) -> float | None:
        if covered is None or required is None or float(required) <= 0:
            return None
        return round(min(100.0, max(0.0, float(covered) / float(required) * 100)), 1)

    @classmethod
    def assess(
        cls,
        profile: dict[str, Any],
        hlv_result: dict[str, Any],
        health_cover_target: float,
        retirement_gap: float | None = None,
        life_coverage_gap: float | None = None,
        health_coverage_gap: float | None = None,
    ) -> dict[str, Any]:
        existing_life_cover = profile.get("existing_life_cover")
        existing_health_cover = profile.get("existing_health_cover")
        required_hlv = hlv_result.get("total_requirement")
        emergency_corpus = hlv_result.get("emergency_corpus")
        savings = profile.get("savings") or profile.get("existing_investments")
        investments = profile.get("existing_investments")
        medical_conditions = str(profile.get("medical_conditions") or "").strip().lower()
        age = int(profile.get("age") or 30)

        # 1. Life Protection Score
        life_protection_score = (
            cls._ratio_score(
                max(0.0, float(required_hlv) - life_coverage_gap)
                if required_hlv is not None and life_coverage_gap is not None
                else existing_life_cover,
                required_hlv,
            )
            if existing_life_cover is not None and required_hlv and float(required_hlv) > 0
            else (100.0 if required_hlv and float(required_hlv) <= 0 else 50.0)
        )

        # 2. Health Protection Score
        health_protection_score = (
            cls._ratio_score(
                max(0.0, health_cover_target - health_coverage_gap)
                if health_coverage_gap is not None
                else existing_health_cover,
                health_cover_target,
            )
            if existing_health_cover is not None and health_cover_target > 0
            else 50.0
        )

        # 3. Critical Illness Score (Screens pre-existing risks vs dedicated cover)
        has_critical_condition = any(
            cond in medical_conditions for cond in ("diabetes", "hypertension", "heart", "cardiac", "cancer", "kidney", "asthma")
        )
        if existing_health_cover and float(existing_health_cover) >= 1_000_000:
            critical_illness_score = 90.0
        elif existing_health_cover and float(existing_health_cover) >= 500_000:
            critical_illness_score = 65.0 if not has_critical_condition else 45.0
        elif has_critical_condition:
            critical_illness_score = 30.0
        elif age >= 45:
            critical_illness_score = 40.0
        else:
            critical_illness_score = 60.0

        # 4. Retirement Readiness Score
        if retirement_gap is not None and investments is not None:
            total_retirement_need = float(investments) + retirement_gap
            retirement_score = (
                100.0
                if total_retirement_need <= 0
                else round(min(100.0, max(0.0, float(investments) / total_retirement_need * 100)), 1)
            )
        elif investments and float(investments) > 0:
            income = float(profile.get("annual_income") or 0)
            years_to_retire = max(5, 60 - age)
            target_accum = max(100_000.0, income * 10 * (1 - years_to_retire / 40))
            retirement_score = round(min(100.0, max(0.0, (float(investments) / target_accum) * 100)), 1)
        else:
            retirement_score = 45.0

        # 5. Emergency Fund Score
        if savings and emergency_corpus and float(emergency_corpus) > 0:
            emergency_fund_score = cls._ratio_score(savings, emergency_corpus)
        else:
            income = float(profile.get("annual_income") or 0)
            target_emergency = (income * 0.45) if income > 0 else 200_000.0
            emergency_fund_score = round(min(100.0, max(0.0, (float(savings or 0) / target_emergency) * 100)), 1) if savings else 50.0

        scores = {
            "life_protection_score": life_protection_score,
            "health_protection_score": health_protection_score,
            "critical_illness_score": critical_illness_score,
            "retirement_score": retirement_score,
            "retirement_readiness_score": retirement_score,
            "emergency_fund_score": emergency_fund_score,
        }

        eval_values = [
            life_protection_score, health_protection_score,
            critical_illness_score, retirement_score, emergency_fund_score
        ]
        overall_score = round(sum(eval_values) / len(eval_values), 1)

        return {
            **scores,
            "overall_score": overall_score,
            "overall_insurance_score": overall_score,
            "overall_label": (
                "Excellent" if overall_score >= 85 else
                "Good" if overall_score >= 70 else
                "Moderate" if overall_score >= 50 else
                "Needs Immediate Attention"
            ),
            "available_component_count": len(eval_values),
            "component_count": 5,
            "retirement_gap": retirement_gap,
            "loans": hlv_result.get("loan_liability_corpus"),
            "dependents": DependencyScoreService.total_dependents(profile),
            "health_cover_target": health_cover_target,
            "scoring_assumptions": {
                "overall": "Balanced composite of life, health, critical illness, retirement, and emergency scores.",
                "life": "Existing active life cover measured against total calculated HLV need.",
                "health": "Active health coverage measured against location & dependent health target.",
                "critical_illness": "Evaluation of pre-existing condition exposure against comprehensive critical illness buffer.",
                "retirement": "Investment accumulation vs. projected retirement capital requirement.",
                "emergency_fund": "Liquid reserves evaluated against a 12-month emergency expense requirement.",
            },
        }
