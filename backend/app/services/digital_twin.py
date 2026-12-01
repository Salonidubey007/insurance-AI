"""Insurance Digital Twin and Lifelong Protection Roadmap Engines."""

from datetime import datetime
from typing import Any
from app.recommender import calculate_advanced_hlv
from app.services.coverage_gap import CoverageGapService
from app.services.inflation import InflationService


class InsuranceDigitalTwin:
    """Builds a dynamic simulation of a customer's future protection needs over time."""

    @classmethod
    def simulate(cls, profile: dict[str, Any]) -> dict[str, Any]:
        age = int(profile.get("age") or 30)
        income = float(profile.get("annual_income") or 1_000_000.0)
        current_exp = float(profile.get("monthly_expenses") or (income * 0.40) / 12.0)
        existing_life = float(profile.get("existing_life_cover") or 0.0)
        existing_health = float(profile.get("existing_health_cover") or 0.0)
        children = int(profile.get("children_count") or 0)
        inflation = InflationService()

        horizons = [5, 10, 20]
        years_to_retire = max(0, 60 - age)
        if years_to_retire > 0 and years_to_retire not in horizons:
            horizons.append(years_to_retire)
        horizons.sort()

        simulations = []
        for t in horizons:
            projected_age = age + t
            is_retired = projected_age >= 60

            # 1. Living cost projection
            projected_annual_exp = (current_exp * 12.0) * ((1 + 0.06) ** t)

            # 2. Healthcare cost inflation (10% per annum doubles every ~7 years)
            projected_health_target = (
                CoverageGapService.health_cover_target(profile) * ((1 + 0.10) ** t)
            )

            # 3. Education cost inflation (8% p.a.) if children still in schooling age
            edu_factor = max(0, (18 - t)) / 18.0 if children > 0 else 0.0
            projected_edu_cost = (
                (children * 2_500_000.0 * ((1 + 0.08) ** t)) * edu_factor
            )

            # 4. HLV Requirement at year t
            remaining_work_years = max(0, 60 - projected_age)
            future_hlv_need = (
                (projected_annual_exp * remaining_work_years) + projected_edu_cost
            ) if not is_retired else (projected_annual_exp * 5.0)

            future_life_gap = max(0.0, future_hlv_need - existing_life)
            future_health_gap = max(0.0, projected_health_target - existing_health)
            life_adequacy = (
                round(min(100.0, (existing_life / future_hlv_need * 100)), 1)
                if future_hlv_need > 0 else 100.0
            )
            health_adequacy = (
                round(min(100.0, (existing_health / projected_health_target * 100)), 1)
                if projected_health_target > 0 else 100.0
            )

            simulations.append({
                "horizon_years": t,
                "projected_age": projected_age,
                "status": "Retired" if is_retired else "Active Earning",
                "projected_annual_living_cost": round(projected_annual_exp, 2),
                "projected_health_cover_need": round(projected_health_target, 2),
                "projected_education_need": round(projected_edu_cost, 2),
                "projected_hlv_requirement": round(future_hlv_need, 2),
                "future_life_gap": round(future_life_gap, 2),
                "future_health_gap": round(future_health_gap, 2),
                "life_coverage_adequacy_pct": life_adequacy,
                "health_coverage_adequacy_pct": health_adequacy,
                "risk_commentary": (
                    "Severe health coverage erosion due to 10% medical inflation. Recommend expanding with a Super Top-Up."
                    if health_adequacy < 40 else
                    "Life coverage deficit expands as salary and living standards compound."
                    if life_adequacy < 50 else
                    "Protection trajectory maintains acceptable risk tolerance."
                ),
            })

        return {
            "current_age": age,
            "simulations": simulations,
            "inflation_assumptions": {
                "living_inflation": "6.0% p.a.",
                "medical_inflation": "10.0% p.a.",
                "education_inflation": "8.0% p.a.",
            },
            "twin_insights": [
                f"In 10 years (at age {age+10}), medical treatments that cost ₹10 Lakhs today will cost ₹{10_00_000 * (1.10**10):,.0f} due to medical inflation.",
                "Term life protection becomes less critical after age 60, transitioning priorities to comprehensive healthcare and inflation-adjusted pension annuities.",
                "Children education corpus must be protected with dedicated term life coverage until children graduate."
            ],
        }


class PersonalizedProtectionRoadmap:
    """Generates an actionable, milestone-based protection roadmap timeline."""

    @classmethod
    def generate(cls, profile: dict[str, Any]) -> dict[str, Any]:
        current_year = datetime.now().year
        age = int(profile.get("age") or 30)
        annual_income = float(profile.get("annual_income") or 900_000.0)
        existing_life = float(profile.get("existing_life_cover") or 0.0)
        existing_health = float(profile.get("existing_health_cover") or 0.0)
        loans = float(profile.get("outstanding_loans") or 0.0)
        children = int(profile.get("children_count") or 0)

        # Baseline targets
        target_term_life = max(10_000_000.0, annual_income * 12 + loans)
        target_health_base = 1_000_000.0
        target_super_topup = 2_500_000.0

        milestones = []

        # Phase 1: Foundation (Current Year)
        p1_actions = []
        is_life_covered = existing_life >= target_term_life * 0.75
        is_health_covered = existing_health >= 500_000

        if not is_life_covered:
            p1_actions.append(f"Lock in Pure Term Life Insurance of at least ₹{target_term_life/100000:.0f} Lakhs (12–15x annual income + loans).")
        if not is_health_covered:
            p1_actions.append(f"Establish Base Health Insurance Floater (Minimum ₹{target_health_base/100000:.0f} Lakhs) with Zero Room-Rent Capping.")
        if is_life_covered and is_health_covered:
            p1_actions.append("Base life and health foundations are active. Review policy renewal dates and verify nominee designations.")

        milestones.append({
            "stage_id": 1,
            "year": current_year,
            "target_age": age,
            "phase": "Immediate Foundation",
            "tagline": "Income Replacement & Hospitalization Shield",
            "priority": "Immediate (Do within 30 days)",
            "actions": p1_actions,
            "status": "Completed" if (is_life_covered and is_health_covered) else "Action Required",
            "target_life_cover": target_term_life,
            "target_health_cover": target_health_base,
            "why_now": f"At age {age}, term life premiums are at their lowest lifetime rates and no medical tests are typically required.",
            "consequence_of_delay": "Waiting until age 40 can double term insurance premiums and risk pre-existing disease exclusions.",
            "estimated_monthly_budget": f"₹{max(900, int(annual_income * 0.02 / 12)):,}/month",
            "cta_label": "Find Foundation Plans",
            "cta_path": "/insurance/life" if not is_life_covered else "/insurance/health",
        })

        # Phase 2: Fortification & Health Escalation (Year + 1)
        milestones.append({
            "stage_id": 2,
            "year": current_year + 1,
            "target_age": age + 1,
            "phase": "Family Fortification & Super Top-Up",
            "tagline": "Protect Against Mega Medical Inflation & Illnesses",
            "priority": "High (Within 12 months)",
            "actions": [
                f"Attach a Super Top-Up Health Cover of ₹{target_super_topup/100000:.0f} Lakhs (cost-effective ₹5 Lakh deductible).",
                "Enroll in standalone Critical Illness Cover (₹15–25 Lakhs) covering cancer, heart attack, and kidney failure.",
                "Verify vehicle insurance has Zero Depreciation and Engine Protect riders."
            ],
            "status": "Upcoming",
            "target_life_cover": target_term_life,
            "target_health_cover": target_health_base + target_super_topup,
            "why_now": "Hospital charges inflate at ~14% per year in India; a ₹5–10 Lakh basic cover can exhaust in a single intensive ICU admission.",
            "consequence_of_delay": "Without a Super Top-Up, catastrophic hospitalizations force families to liquidate retirement mutual funds or take loans.",
            "estimated_monthly_budget": "₹600–1,200/month",
            "cta_label": "Explore Super Top-Up Plans",
            "cta_path": "/insurance/health",
        })

        # Phase 3: Goal & Education Protection (Year + 3 to 5)
        milestones.append({
            "stage_id": 3,
            "year": current_year + 3,
            "target_age": age + 3,
            "phase": "Children’s Future & Debt Shield",
            "tagline": "Ringfence Education Corpus & Big Liabilities",
            "priority": "Medium",
            "actions": [
                "Re-evaluate HLV after salary hikes and incremental home loan commitments.",
                "Ensure term plan includes Waiver of Premium on Disability rider so protection continues if earning stops.",
                "Ringfence children’s higher education corpus against sudden premature demise."
            ],
            "status": "Planned",
            "target_life_cover": target_term_life * 1.3,
            "target_health_cover": target_health_base + target_super_topup,
            "why_now": f"{'Children are dependent on household earnings;' if children > 0 else 'Family financial responsibilities expand;'} higher education costs grow at 8–10% annually.",
            "consequence_of_delay": "Under-insured debt forces banks to claim family property if something happens to the primary earner.",
            "estimated_monthly_budget": "₹1,200–2,000/month",
            "cta_label": "Simulate Life Milestones",
            "cta_path": "/life-events",
        })

        # Phase 4: Wealth Preservation & Retirement (Age 55–60)
        retire_year = current_year + max(5, 60 - age)
        milestones.append({
            "stage_id": 4,
            "year": retire_year,
            "target_age": 60,
            "phase": "Golden Years Preservation",
            "tagline": "Senior Healthcare & Guaranteed Pension",
            "priority": "Long-term Strategic",
            "actions": [
                "Transition base health cover to guaranteed lifetime renewable senior citizen coverage without restrictive room-rent limits.",
                "Wind down pure term life cover as outstanding loans reach zero and children become financially independent.",
                "Convert retirement savings into regular guaranteed annuity / pension streams."
            ],
            "status": "Strategic Goal",
            "target_life_cover": 0.0,
            "target_health_cover": 2_500_000.0,
            "why_now": "Post-retirement, earned income stops but medical and living costs continue to rise with inflation.",
            "consequence_of_delay": "Entering health insurance after age 60 triggers mandatory 20–30% co-payments and high loading.",
            "estimated_monthly_budget": "Funded from retirement corpus",
            "cta_label": "Open Future Cost Simulator",
            "cta_path": "/digital-twin",
        })

        # Completion rate
        completed_count = sum(1 for m in milestones if m["status"] == "Completed")
        completion_pct = int((completed_count / len(milestones)) * 100)
        if is_life_covered and not is_health_covered:
            completion_pct = 25
        elif not is_life_covered and is_health_covered:
            completion_pct = 25

        return {
            "roadmap_title": f"Personalized Financial Protection Roadmap ({profile.get('full_name') or 'Customer'})",
            "customer_name": profile.get("full_name") or "Customer",
            "current_age": age,
            "generated_year": current_year,
            "completion_pct": completion_pct,
            "total_recommended_life": target_term_life,
            "total_recommended_health": target_health_base + target_super_topup,
            "cost_of_delay_note": f"Starting at age {age} saves you approximately 45–60% on 30-year term insurance premiums compared to waiting until age 40.",
            "milestones": milestones,
        }
