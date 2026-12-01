from fastapi import APIRouter, Depends, HTTPException
from app import csv_store
from app.schemas.comparison import CompareRequest, CompareResponse, PolicyCompareItem
from app.api.deps import get_current_active_user
from app.services.affordability import AffordabilityService
from app.services.suitability import SuitabilityService

router = APIRouter(prefix="/api/compare", tags=["Policy Comparison"])


@router.post("", response_model=CompareResponse)
async def compare_policies(
    request: CompareRequest,
    current_user: dict = Depends(get_current_active_user),  # any logged-in user
):
    """
    Compare 2–4 policies side by side.
    Returns premium, coverage, CSR, waiting period, benefits
    and highlights the best value in each category.
    """
    # ── Fetch each requested policy ──────────────────────────────────────────
    policies = []
    for pid in request.policy_ids:
        policy = csv_store.get_policy(pid)
        if not policy:
            raise HTTPException(status_code=404, detail=f"Policy {pid} not found")
        if not policy.get("is_active", True):
            raise HTTPException(status_code=400, detail=f"Policy {pid} is no longer active")
        policies.append(policy)

    categories = {str(policy.get("category") or "").casefold() for policy in policies}
    if len(categories) != 1:
        raise HTTPException(status_code=422, detail="Policies must belong to the same category")

    # Missing catalog values stay unknown; a genuine zero remains comparable.
    premiums = [p["premium"] for p in policies if p.get("premium") is not None]
    coverages = [p["coverage"] for p in policies if p.get("coverage") is not None]
    csrs = [p["claim_settlement_ratio"] for p in policies if p.get("claim_settlement_ratio") is not None]

    min_premium   = min(premiums)   if premiums  else None
    max_coverage  = max(coverages)  if coverages else None
    max_csr       = max(csrs)       if csrs      else None
    user_has_medical_data = bool(
        current_user.get("medical_conditions")
        or any(current_user.get(field) is True for field in (
            "diabetes", "hypertension", "asthma", "heart_disease",
            "cancer_history", "kidney_disease", "stroke_history",
        ))
    )

    # ── Build comparison items with verdict flags ─────────────────────────────
    items = []
    for p in policies:
        affordability = AffordabilityService.assess(
            float(p.get("premium") or 0), current_user.get("annual_income")
        )
        suitability = SuitabilityService.assess(current_user, p, None, affordability)
        medical_text = str(current_user.get("medical_conditions") or "").casefold()
        has_reported_condition = user_has_medical_data and "none" not in medical_text
        risk_match = (
            suitability["breakdown"]["disease_match"]
            if str(p.get("category") or "").casefold() == "health insurance"
            and has_reported_condition
            else None
        )
        benefit_items = [
            item.strip() for item in str(p.get("benefits") or "").split(";")
            if item.strip()
        ]
        items.append(PolicyCompareItem(
            id=p["id"],
            policy_name=p["policy_name"],
            provider=p["provider"],
            category=p["category"],
            subcategory=p.get("subcategory"),
            premium=p["premium"],
            coverage=p["coverage"],
            claim_settlement_ratio=p.get("claim_settlement_ratio"),
            network_hospitals=p.get("network_hospitals"),
            waiting_period_days=p.get("waiting_period_days"),
            copay_percentage=p.get("copay_percentage"),
            room_rent_limit_percentage=p.get("room_rent_limit_percentage"),
            restoration_benefit=p.get("restoration_benefit"),
            no_claim_bonus=p.get("no_claim_bonus"),
            customer_service_score=p.get("customer_service_score"),
            premium_paying_term_years=p.get("premium_paying_term_years"),
            policy_term_years=p.get("policy_term_years"),
            maturity_benefit=p.get("maturity_benefit"),
            death_benefit=p.get("death_benefit"),
            tax_benefit=p.get("tax_benefit"),
            policy_definition=p.get("policy_definition"),
            target_audience=p.get("target_audience"),
            benefits=p.get("benefits"),
            eligibility_criteria=p.get("eligibility_criteria"),
            description=p.get("description"),
            exclusions=p.get("exclusions"),
            coverage_details=p.get("coverage_details"),
            covered_conditions=p.get("covered_conditions"),
            riders=p.get("riders"),
            min_entry_age=p.get("min_entry_age"),
            max_entry_age=p.get("max_entry_age"),
            family_coverage=p.get("family_coverage"),
            affordability_score=affordability["score"],
            risk_match_score=risk_match,
            benefit_count=len(benefit_items) if p.get("benefits") else None,
            # highlight the winner in each category
            cheapest_premium = (p["premium"] == min_premium),
            highest_coverage = (p["coverage"] == max_coverage),
            best_csr = (
                p.get("claim_settlement_ratio") is not None
                and p["claim_settlement_ratio"] == max_csr
            ),
        ))

    # ── Build a plain-English summary ─────────────────────────────────────────
    summary_parts = []

    cheapest = next((i for i in items if i.cheapest_premium), None)
    if cheapest:
        summary_parts.append(f"{cheapest.policy_name} has the lowest premium (₹{cheapest.premium:,.0f}/yr)")

    best_cover = next((i for i in items if i.highest_coverage), None)
    if best_cover:
        summary_parts.append(f"{best_cover.policy_name} offers the highest coverage (₹{best_cover.coverage/100000:.0f}L)")

    best_csr_item = next((i for i in items if i.best_csr), None)
    if best_csr_item:
        summary_parts.append(
            f"{best_csr_item.policy_name} has the best claim settlement ratio ({best_csr_item.claim_settlement_ratio:.1f}%)"
        )

    summary = " | ".join(summary_parts) if summary_parts else "No comparison data available"

    return CompareResponse(policies=items, summary=summary)
