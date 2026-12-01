"""Policy-purchase risk indicators based on available policy and profile data."""

from app.schemas.risk import PolicyRiskRequest, PolicyRiskResult, RiskFactor


# Category risk scores — inherent risk of the product type
CATEGORY_RISK: dict[str, tuple[int, str]] = {
    "life insurance": (0, "No category-level penalty is applied."),
    "health insurance": (0, "No category-level penalty is applied."),
    "motor insurance": (0, "No category-level penalty is applied."),
    "property insurance": (0, "No category-level penalty is applied."),
    "travel insurance": (0, "No category-level penalty is applied."),
    "corporate insurance": (0, "No category-level penalty is applied."),
    "sme insurance": (0, "No category-level penalty is applied."),
    "critical illness": (10, "Review condition definitions and exclusions."),
    "whole life": (10, "Review surrender and long-term policy conditions."),
    "pension": (15, "Review access, surrender, and long-term policy conditions."),
    "retirement plan": (15, "Review access, surrender, and long-term policy conditions."),
    "ulip": (25, "Market-linked value can fluctuate; review charges and fund risks."),
}


def assess_policy_risk(policy: dict, request: PolicyRiskRequest) -> PolicyRiskResult:
    """
    Score how risky it is for this user to buy this specific policy.
    Returns a 0–100 risk score with individual factor breakdown.
    """
    score = 0
    factors: list[RiskFactor] = []

    csr      = policy.get("claim_settlement_ratio")
    waiting  = policy.get("waiting_period_days")
    premium  = float(policy.get("premium") or 0)
    category = str(policy.get("subcategory") or policy.get("category") or "").casefold()

    # ── Factor 1: Claim Settlement Ratio ─────────────────────────────────────
    if csr is not None:
        if csr >= 98:
            severity = "Low"
            addition = 0
            detail = f"Reported claim settlement ratio is {csr:.1f}%; this historical measure does not guarantee future claim outcomes."
        elif csr >= 95:
            severity = "Medium"
            addition = 15
            detail = f"Reported claim settlement ratio is {csr:.1f}%; review its reporting period and methodology."
        elif csr >= 90:
            severity = "High"
            addition = 25
            detail = f"Reported claim settlement ratio is {csr:.1f}%; review its reporting period and methodology."
        else:
            severity = "High"
            addition = 40
            detail = f"Reported claim settlement ratio is {csr:.1f}%; compare current and consistently reported insurer data."

        score += addition
        if addition > 0:
            factors.append(RiskFactor(
                factor="Claim Settlement Ratio",
                detail=detail,
                severity=severity,
            ))

    # ── Factor 2: Waiting Period ──────────────────────────────────────────────
    if waiting is not None and waiting > 90:
        score += 25
        factors.append(RiskFactor(
            factor="Long Waiting Period",
            detail=f"The catalog reports a {waiting}-day waiting period; the contract defines the conditions and benefits it applies to.",
            severity="High",
        ))
    elif waiting is not None and waiting > 30:
        score += 15
        factors.append(RiskFactor(
            factor="Moderate Waiting Period",
            detail=f"The catalog reports a {waiting}-day waiting period; check the policy wording for covered conditions and exclusions.",
            severity="Medium",
        ))
    elif waiting is not None and waiting > 0:
        score += 5
        factors.append(RiskFactor(
            factor="Short Waiting Period",
            detail=f"The catalog reports a {waiting}-day waiting period; check the policy wording for covered conditions and exclusions.",
            severity="Low",
        ))

    # ── Factor 3: Category Risk ───────────────────────────────────────────────
    cat_addition, cat_reason = CATEGORY_RISK.get(category, (0, "No category-level risk assumption is available."))
    score += cat_addition
    if cat_addition > 0:
        severity = "High" if cat_addition >= 20 else "Medium"
        factors.append(RiskFactor(
            factor=f"{category} Product Risk",
            detail=cat_reason,
            severity=severity,
        ))

    # ── Factor 4: Affordability Risk ─────────────────────────────────────────
    income = request.annual_income
    if income and income > 0 and premium > 0:
        premium_ratio = premium / income   # what % of income goes to this premium
        if premium_ratio > 0.15:
            score += 30
            factors.append(RiskFactor(
                factor="Unaffordable Premium",
                detail=(
                    f"Premium is {premium_ratio*100:.1f}% of reported annual income; "
                    "this exceeds the advisory affordability bands."
                ),
                severity="High",
            ))
        elif premium_ratio > 0.10:
            score += 15
            factors.append(RiskFactor(
                factor="Borderline Affordability",
                detail=(
                    f"Premium is {premium_ratio*100:.1f}% of reported annual income; "
                    "review the cost against your budget."
                ),
                severity="Medium",
            ))

    # ── Clamp score to 0–100 ─────────────────────────────────────────────────
    score = min(100, max(0, score))

    # ── Overall label and verdict ─────────────────────────────────────────────
    if score >= 60:
        label = "High Risk"
        verdict = (
            f"Buying {policy['policy_name']} carries significant risk. "
            "Review the factors above carefully before purchasing. "
            "Consider comparing with other policies."
        )
    elif score >= 30:
        label = "Medium Risk"
        verdict = (
            f"{policy['policy_name']} is a reasonable choice but has some concerns. "
            "Read the policy document carefully, especially waiting periods and exclusions."
        )
    else:
        label = "Low Risk"
        verdict = (
            f"{policy['policy_name']} is a low-risk purchase for your profile. "
            "The available policy and profile data produced few risk flags; review the policy wording before purchase."
        )

    # If no risk factors were added, explicitly say so
    if not factors:
        factors.append(RiskFactor(
            factor="No Significant Risk Factors",
            detail="No high-risk flags were identified in the available policy fields; missing catalog data is not evidence of low risk.",
            severity="Low",
        ))

    return PolicyRiskResult(
        policy_id=policy["id"],
        policy_name=policy["policy_name"],
        provider=policy["provider"],
        overall_score=score,
        overall_label=label,
        risk_factors=factors,
        verdict=verdict,
    )
