"""Life Event Planning Engine for InsureAI."""

from typing import Any
from app.recommender import calculate_advanced_hlv
from app.services.coverage_gap import CoverageGapService
from app.services.inflation import InflationService


class LifeEventPlanningService:
    SUPPORTED_EVENTS = {
        "marriage": "Marriage",
        "child_birth": "Child Birth",
        "home_purchase": "Home Purchase",
        "retirement": "Retirement",
        "business_startup": "Business Startup",
        "job_change": "Job Change",
        "relocation": "Relocation",
    }

    @classmethod
    def simulate_event(
        cls,
        current_profile: dict[str, Any],
        event_type: str,
        parameters: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        params = parameters or {}
        event_key = event_type.strip().lower().replace(" ", "_")
        baseline_hlv = calculate_advanced_hlv(current_profile)
        baseline_req = baseline_hlv["total_requirement"]
        existing_life = float(current_profile.get("existing_life_cover") or 0)
        baseline_gap = max(0.0, baseline_req - existing_life)
        current_health_target = CoverageGapService.health_cover_target(current_profile)
        existing_health = float(current_profile.get("existing_health_cover") or 0)

        simulated_profile = dict(current_profile)
        impact_summary = ""
        actionable_recommendations = []
        new_health_target = current_health_target

        if event_key == "marriage":
            simulated_profile["spouse_count"] = 1
            simulated_profile["dependents"] = int(simulated_profile.get("dependents") or 0) + 1
            # Living expenses typically increase by ~30%
            current_exp = float(simulated_profile.get("monthly_expenses") or 0)
            simulated_profile["monthly_expenses"] = current_exp * 1.30
            new_health_target = max(current_health_target, 1_000_000.0)
            impact_summary = "Marriage introduces spousal dependency, increases monthly living costs by ~30%, and requires upgrading from individual health to a Family Floater."
            actionable_recommendations = [
                "Upgrade base health insurance to a ₹10 Lakh+ Family Floater policy with maternity benefits.",
                "Increase term life cover to protect spouse income replacement needs.",
                "Update policy nominations and beneficiaries across all active policies."
            ]

        elif event_key in ("child_birth", "childbirth"):
            simulated_profile["children_count"] = int(simulated_profile.get("children_count") or 0) + 1
            simulated_profile["dependents"] = int(simulated_profile.get("dependents") or 0) + 1
            new_health_target = max(current_health_target, 1_000_000.0)
            impact_summary = "A newborn adds an immediate higher-education corpus requirement and pediatric health coverage needs."
            actionable_recommendations = [
                "Add newborn to family health floater plan post 90 days of birth.",
                "Expand term life cover by the projected college education corpus.",
                "Explore disciplined child education accumulation vehicles with waiver-of-premium riders."
            ]

        elif event_key in ("home_purchase", "home_loan"):
            loan_added = float(params.get("new_loan_amount") or 5_000_000.0)
            new_emi = float(params.get("new_monthly_emi") or (loan_added * 0.0085))
            simulated_profile["outstanding_loans"] = float(simulated_profile.get("outstanding_loans") or 0) + loan_added
            simulated_profile["monthly_emi"] = float(simulated_profile.get("monthly_emi") or 0) + new_emi
            impact_summary = f"Taking a ₹{loan_added:,.0f} home loan creates an immediate debt liability that must be matched rupee-for-rupee with life cover to shield your family from foreclosure."
            actionable_recommendations = [
                f"Secure ₹{loan_added:,.0f} term life insurance cover specifically assigned to debt liability protection.",
                "Enroll in comprehensive Home Insurance covering structure and contents against fire, natural catastrophes, and burglary."
            ]

        elif event_key == "retirement":
            simulated_profile["age"] = 60
            new_health_target = max(current_health_target, 1_500_000.0)
            impact_summary = "At retirement, term life cover need decreases as liabilities are settled, while senior healthcare and regular pension income become top priorities."
            actionable_recommendations = [
                "Transition to dedicated Senior Citizen Health Insurance or add a Super Top-Up to combat medical inflation.",
                "Lock in guaranteed pension or immediate annuity plans for lifetime inflation-adjusted cashflow."
            ]

        elif event_key in ("business_startup", "entrepreneurship"):
            simulated_profile["user_type"] = "SME Customer"
            impact_summary = "Starting a business transitions personal risk into commercial liabilities, necessitating commercial asset and liability shields."
            actionable_recommendations = [
                "Procure Professional Indemnity and Commercial General Liability insurance.",
                "Insure business inventory and machinery with a Fire & Burglary policy.",
                "Provide Group Health Cover to retain early employees and comply with statutory requirements."
            ]

        elif event_key == "job_change":
            income_hike = float(params.get("salary_increase_pct") or 25.0)
            old_income = float(simulated_profile.get("annual_income") or 0)
            simulated_profile["annual_income"] = old_income * (1 + income_hike / 100.0)
            impact_summary = "A job transition exposes gaps during corporate group-cover transition periods and creates higher lifestyle living-cost standards."
            actionable_recommendations = [
                "Ensure you own a personal independent health policy so you are never unprotected between employer tenures.",
                "Review term insurance adequacy against your elevated lifestyle and earning trajectory."
            ]

        elif event_key == "relocation":
            new_tier = str(params.get("new_location_tier") or "Metro")
            simulated_profile["location_tier"] = new_tier
            impact_summary = f"Relocating to a {new_tier} city increases the cost of living multiplier and higher education estimates."
            actionable_recommendations = [
                "Adjust HLV living cost buffer to align with metro healthcare and living costs.",
                "Verify network hospital presence of your health insurer in the new destination."
            ]

        else:
            impact_summary = "Life milestone simulation."
            actionable_recommendations = ["Review active policy portfolio."]

        # Calculate new HLV and Gaps
        post_hlv = calculate_advanced_hlv(simulated_profile)
        post_req = post_hlv["total_requirement"]
        post_gap = max(0.0, post_req - existing_life)
        hlv_delta = post_req - baseline_req
        gap_delta = post_gap - baseline_gap
        health_gap_delta = max(0.0, new_health_target - existing_health)

        return {
            "event_type": event_type,
            "event_title": cls.SUPPORTED_EVENTS.get(event_key, event_type.title()),
            "impact_summary": impact_summary,
            "baseline": {
                "required_hlv": baseline_req,
                "existing_life_cover": existing_life,
                "coverage_gap": baseline_gap,
                "health_cover_target": current_health_target,
                "existing_health_cover": existing_health,
            },
            "post_event": {
                "required_hlv": post_req,
                "coverage_gap": post_gap,
                "health_cover_target": new_health_target,
                "hlv_breakdown": post_hlv,
            },
            "delta": {
                "hlv_change": round(hlv_delta, 2),
                "gap_change": round(gap_delta, 2),
                "health_target_change": round(new_health_target - current_health_target, 2),
            },
            "actionable_recommendations": actionable_recommendations,
        }
