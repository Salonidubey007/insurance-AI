"""Transparent insurance recommendation and HLV calculations."""

from typing import Any
from app.config import get_settings
from app.schemas.recommendation import RecommendationScore
from app.schemas.risk import PolicyRiskRequest
from app.risk_engine import assess_policy_risk
from app.services.coverage_gap import CoverageGapService
from app.services.affordability import AffordabilityService
from app.services.confidence_score import ConfidenceScoreService
from app.services.recommendation_confidence import RecommendationConfidenceService
from app.services.dependency_score import DependencyScoreService
from app.services.financial_resilience import FinancialResilienceService
from app.services.goal_classification import GoalClassification, GoalClassificationService
from app.services.inflation import InflationService
from app.services.medical_severity import MedicalSeverityService
from app.services.provider_quality import ProviderQualityService
from app.services.suitability import SuitabilityService
from app.services.policy_ranking import PolicyRankingService, RANKING_WEIGHTS


# ─────────────────────────────────────────────────────────────────────────────
# 1. ACTUARIAL BENCHMARKS & LIFESTYLE MULTIPLIERS
# ─────────────────────────────────────────────────────────────────────────────

# Lifestyle multipliers adjust future cost of living based on geographic inflation
_settings = get_settings()
LIFESTYLE_MULTIPLIERS: dict[str, float] = {
    "metro": _settings.LOCATION_MULTIPLIER_METRO,
    "urban": _settings.LOCATION_MULTIPLIER_URBAN,
    "semi urban": _settings.LOCATION_MULTIPLIER_SEMI_URBAN,
    "rural": _settings.LOCATION_MULTIPLIER_RURAL,
}

# Average cost to fund higher graduation & post-graduation per child
EDUCATION_COST_BY_TIER: dict[str, float] = {
    "metro": _settings.EDUCATION_COST_METRO,
    "urban": _settings.EDUCATION_COST_URBAN,
    "semi urban": _settings.EDUCATION_COST_SEMI_URBAN,
    "rural": _settings.EDUCATION_COST_RURAL,
}

MAX_HLV_HORIZON_YEARS = 25


# ─────────────────────────────────────────────────────────────────────────────
# 2. ADVANCED HUMAN LIFE VALUE (HLV) ENGINE
# ─────────────────────────────────────────────────────────────────────────────

def calculate_advanced_hlv(user: dict[str, Any]) -> dict[str, float]:
    """
    Computes Human Life Value (HLV) using comprehensive living cost,
    education corpus, loan liabilities, emergency buffer, and existing covers.
    """
    age = int(user.get("age") or 30)
    income = float(user.get("annual_income") or 0.0)
    monthly_exp = float(user.get("monthly_expenses") or 0.0)
    monthly_emi = float(user.get("monthly_emi") or 0.0)
    outstanding_loans = float(user.get("outstanding_loans") or 0.0)
    children = int(user.get("children_count") or 0)
    location_tier = str(user.get("location_tier") or "Urban").strip().casefold()
    existing_life = float(user.get("existing_life_cover") or 0.0)

    # Fallback estimations if user hasn't completed specific financial fields
    monthly_expenses_estimated = monthly_exp <= 0 and income > 0
    loan_liability_estimated = outstanding_loans <= 0 and monthly_emi > 0
    if monthly_expenses_estimated:
        monthly_exp = (income * 0.40) / 12.0
    if loan_liability_estimated:
        outstanding_loans = monthly_emi * 12.0 * 5.0  # Assume 5-year average remaining loan

    years_to_retirement = max(0, _settings.RETIREMENT_AGE - age)
    lifestyle_mult = LIFESTYLE_MULTIPLIERS.get(location_tier, 1.00)
    education_cost_per_child = EDUCATION_COST_BY_TIER.get(location_tier, 20_00_000.0)
    inflation = InflationService()

    # Cap the projection to avoid allowing distant retirement dates to dominate the estimate.
    effective_years = min(years_to_retirement, MAX_HLV_HORIZON_YEARS)
    current_annual_living = monthly_exp * 12.0 * lifestyle_mult
    living_cost_corpus = sum(
        inflation.project_living_expense(current_annual_living, year)
        for year in range(1, effective_years + 1)
    )
    education_years_value = user.get("education_years")
    education_years = int(
        _settings.DEFAULT_EDUCATION_YEARS
        if education_years_value is None
        else education_years_value
    )
    future_education_cost = inflation.project_education_cost(education_cost_per_child, education_years)
    education_corpus = children * future_education_cost

    # 3. Outstanding loan liability
    loan_liability_corpus = outstanding_loans

    # Liquidity reserve: one year of current household expenses, not medical inflation.
    emergency_corpus = monthly_exp * 12.0

    # 5. Final Net HLV
    total_requirement = living_cost_corpus + education_corpus + loan_liability_corpus + emergency_corpus
    net_hlv = max(0.0, total_requirement - existing_life)

    return {
        "living_cost_corpus": round(living_cost_corpus, 2),
        "education_corpus": round(education_corpus, 2),
        "loan_liability_corpus": round(loan_liability_corpus, 2),
        "emergency_corpus": round(emergency_corpus, 2),
        "existing_life_cover": round(existing_life, 2),
        "total_requirement": round(total_requirement, 2),
        "net_hlv": round(net_hlv, 2),
        "education_years": float(education_years),
        "current_education_cost_per_child": round(education_cost_per_child, 2),
        "projected_education_cost_per_child": round(future_education_cost, 2),
        "years_to_retirement": float(years_to_retirement),
        "effective_living_cost_horizon_years": float(effective_years),
        "monthly_expenses_estimated": float(monthly_expenses_estimated),
        "loan_liability_estimated": float(loan_liability_estimated),
        **inflation.assumptions(),
    }


# ─────────────────────────────────────────────────────────────────────────────
# 3. AFFORDABILITY & DISPOSABLE SURPLUS ENGINE
# ─────────────────────────────────────────────────────────────────────────────

def calculate_affordability_and_budget(user: dict[str, Any]) -> dict[str, float]:
    """
    Calculates disposable surplus and dedicated insurance budget:
      Disposable Surplus = Income - Living Expenses - Loan EMIs
      Insurance Budget   = min(15% of Annual Income, 40% of Disposable Surplus)
    """
    annual_income = float(user.get("annual_income") or 0.0)
    monthly_exp = float(user.get("monthly_expenses") or 0.0)
    monthly_emi = float(user.get("monthly_emi") or 0.0)
    outstanding_loans = float(user.get("outstanding_loans") or 0.0)

    # Fallback to monthly loans if EMI field is empty
    if monthly_emi <= 0 and outstanding_loans > 0:
        monthly_emi = outstanding_loans / 60.0  # Approximate monthly EMI across 5 years

    # Annual figures
    annual_expenses = (monthly_exp * 12.0) if monthly_exp > 0 else (annual_income * 0.45)
    annual_emis = (monthly_emi * 12.0) if monthly_emi > 0 else 0.0

    disposable_surplus = max(0.0, annual_income - annual_expenses - annual_emis)

    if annual_income > 0:
        if disposable_surplus > 0:
            # Keep the annual allocation bounded by income and available surplus.
            insurance_budget = min(annual_income * 0.15, disposable_surplus * 0.40)
        else:
            # Under severe financial stress, allocate essential minimum term/health protection
            insurance_budget = min(12000.0, annual_income * 0.05)
    else:
        insurance_budget = 0.0

    return {
        "annual_income": round(annual_income, 2),
        "annual_expenses": round(annual_expenses, 2),
        "annual_emis": round(annual_emis, 2),
        "disposable_surplus": round(disposable_surplus, 2),
        "insurance_budget": round(max(0.0, insurance_budget), 2),
    }


def compute_policy_affordability_score(
    annual_income: float,
    premium: float,
) -> tuple[float, str]:
    """Compatibility wrapper for the income-based affordability bands."""
    result = AffordabilityService.assess(premium, annual_income)
    if result["score"] is None:
        return 0.0, result["category"]
    return float(result["score"]) / 100.0, str(result["category"])


# ─────────────────────────────────────────────────────────────────────────────
# 4. PROFILE & UNDERWRITING SCORING (Life-Stage, Persona, Liabilities)
# ─────────────────────────────────────────────────────────────────────────────

def compute_profile_score(
    user: dict[str, Any],
    policy: dict[str, Any],
    hlv: float,
    disposable_surplus: float
) -> float:
    """Return a normalized suitability score from the available profile signals."""
    age = int(user.get("age") or 30)
    dependents = DependencyScoreService.total_dependents(user)
    outstanding_loans = float(user.get("outstanding_loans") or 0.0)
    category = str(policy.get("category") or "").casefold()
    subcategory = str(policy.get("subcategory") or "")
    user_type = str(user.get("user_type") or "Customer")
    existing_life = float(user.get("existing_life_cover") or 0.0)
    existing_health = float(user.get("existing_health_cover") or 0.0)
    existing_text = str(user.get("existing_policies") or "").casefold()
    if user_type in {"SME Customer", "Corporate Customer"}:
        business_fields = [
            bool(user.get("industry_type")),
            float(user.get("annual_turnover") or 0) > 0,
            int(user.get("employee_count") or 0) > 0,
            float(user.get("business_assets") or 0) > 0,
            int(user.get("fleet_size") or 0) > 0,
            bool(user.get("business_location")),
        ]
        if user_type == "Corporate Customer":
            business_fields.append(float(user.get("annual_payroll") or 0) > 0)
        profile_completeness = sum(business_fields) / len(business_fields)
        business_category = category in {
            "sme insurance", "corporate insurance", "health insurance",
            "motor insurance", "property insurance",
        }
        industry = str(user.get("industry_type") or "").casefold()
        product_text = f"{subcategory} {policy.get('target_audience') or ''}".casefold()
        business_relevance = 0.5
        if any(term in product_text for term in ("group health", "employee health", "group medical")):
            business_relevance = float(int(user.get("employee_count") or 0) > 0)
        elif "professional indemnity" in product_text:
            business_relevance = float(bool(industry))
        elif "marine" in product_text:
            business_relevance = float(any(word in industry for word in ("trade", "transport", "logistic", "manufactur", "export")))
        elif "cyber" in product_text:
            business_relevance = float(int(user.get("employee_count") or 0) > 0 and float(user.get("annual_turnover") or 0) > 0)
        elif any(term in product_text for term in ("property", "fire", "asset")):
            business_relevance = float(float(user.get("business_assets") or 0) > 0)
        elif any(term in product_text for term in ("liability", "compensation")):
            business_relevance = float(float(user.get("annual_turnover") or 0) > 0 or float(user.get("business_assets") or 0) > 0)
        elif category == "motor insurance":
            business_relevance = float(int(user.get("fleet_size") or 0) > 0)
        return round(
            (0.25 * profile_completeness)
            + (0.25 * float(business_category))
            + (0.50 * business_relevance),
            4,
        )

    subcategory_signals: list[float] = []
    is_life = category == "life insurance"
    is_health = category == "health insurance"
    is_term = subcategory.casefold() == "term life"
    is_family_health = subcategory.casefold() in {"family floater", "individual health"}
    if is_life:
        subcategory_signals.append(0.9 if dependents or outstanding_loans else 0.5)
        subcategory_signals.append(0.9 if is_term and (dependents or outstanding_loans) else 0.6)
        subcategory_signals.append(
            0.9 if existing_life < hlv else 0.2
        )
    if is_health:
        subcategory_signals.append(0.9 if dependents else 0.75)
        subcategory_signals.append(0.4 if existing_health >= 500_000 or "health" in existing_text else 0.8)
    if category in {"motor insurance", "travel insurance", "property insurance"}:
        subcategory_signals.append(0.8)
    if category in {"corporate insurance", "sme insurance"}:
        subcategory_signals.append(0.8)
    if 18 <= age <= 60:
        subcategory_signals.append(0.8)
    else:
        subcategory_signals.append(0.5)
    return round(sum(subcategory_signals) / len(subcategory_signals), 4) if subcategory_signals else 0.5


SCORING_WEIGHTS: dict[str, float] = RANKING_WEIGHTS


def compute_hlv_adequacy_score(policy: dict[str, Any], required_hlv: float) -> float:
    if str(policy.get("category") or "").casefold() != "life insurance":
        return 1.0
    if required_hlv <= 0:
        return 1.0
    ratio = max(0.0, float(policy.get("coverage") or 0.0)) / required_hlv
    if ratio >= 1.0:
        return 1.0
    if ratio >= 0.75:
        return 0.80
    if ratio >= 0.50:
        return 0.50
    return 0.10


def _filter_candidates(
    policies: list[dict[str, Any]],
    category: str | None,
    subcategory: str | None,
    user: dict[str, Any],
    strict_subcategory: bool = False,
) -> list[dict[str, Any]]:
    active = [policy for policy in policies if policy.get("is_active", True)]
    if not category:
        return []
    categories = {category.casefold()}
    user_type = str(user.get("user_type") or "")
    if user_type == "SME Customer" and category == "SME Insurance":
        categories.add("corporate insurance")
        if int(user.get("employee_count") or 0) > 0:
            categories.add("health insurance")
        if int(user.get("fleet_size") or 0) > 0:
            categories.add("motor insurance")
    elif user_type == "Corporate Customer" and category == "Corporate Insurance":
        categories.update({"health insurance", "property insurance"})
        if float(user.get("annual_turnover") or 0) > 0 or float(user.get("business_assets") or 0) > 0:
            categories.add("sme insurance")
        if int(user.get("fleet_size") or 0) > 0:
            categories.add("motor insurance")
    candidates = [
        policy for policy in active
        if str(policy.get("category") or "").casefold() in categories
    ]
    if not subcategory:
        return candidates
    matching = [
        policy for policy in candidates
        if str(policy.get("subcategory") or "").casefold() == subcategory.casefold()
    ]
    return matching if matching or strict_subcategory else candidates


def _build_explanations(
    classification: Any,
    hlv_info: dict[str, float],
    coverage_gap: float,
    gap_closed_percentage: float | None,
    affordability_score: float,
    affordability_band: str,
    resilience: dict[str, Any],
    medical: dict[str, Any],
    dependency: dict[str, int | float],
    provider: dict[str, Any],
    confidence: dict[str, Any],
    risk_score: float,
    profile_score: float,
    user: dict[str, Any],
    policy: dict[str, Any],
    affordability_ratio: float | None,
    affordability_basis: str,
) -> tuple[str, str]:
    goal = classification.category or "your stated insurance needs"
    if classification.subcategory:
        goal += f" → {classification.subcategory}"
    goal_hi = {
        "Life Insurance": "जीवन बीमा",
        "Health Insurance": "स्वास्थ्य बीमा",
        "Motor Insurance": "मोटर बीमा",
        "Travel Insurance": "यात्रा बीमा",
        "Property Insurance": "संपत्ति बीमा",
        "Corporate Insurance": "कॉर्पोरेट बीमा",
        "SME Insurance": "लघु एवं मध्यम उद्यम बीमा",
    }.get(classification.category or "", "आपकी बताई गई बीमा आवश्यकताएँ")
    goal_hi += {
        "Term Life": " → टर्म जीवन बीमा",
        "Multi Trip": " → बहु-यात्रा",
        "Motor Floater": " → मोटर फ्लोटर",
        "Individual Health": " → व्यक्तिगत स्वास्थ्य बीमा",
        "Single Trip": " → एकल यात्रा",
        "Retirement Plan": " → सेवानिवृत्ति योजना",
        "Child Plan": " → बाल बीमा योजना",
    }.get(classification.subcategory or "", "")
    assumptions = InflationService().assumptions()
    dependents = int(dependency["total_dependents"])
    liabilities = hlv_info["loan_liability_corpus"]
    liabilities_source = (
        "estimated from monthly EMI" if hlv_info["loan_liability_estimated"]
        else "reported"
    )
    net_hlv = hlv_info["net_hlv"]
    horizon = int(hlv_info["effective_living_cost_horizon_years"])
    gap_text = f"₹{max(0.0, coverage_gap):,.0f}"
    closure_text = (
        f"This policy covers {gap_closed_percentage:.0%} of the remaining gap."
        if gap_closed_percentage is not None
        else "Life coverage gap closure does not apply to this non-life policy."
    )
    closure_hi = (
        f"यह पॉलिसी शेष कमी का {gap_closed_percentage:.0%} पूरा करती है।"
        if gap_closed_percentage is not None
        else "यह गैर-जीवन पॉलिसी है, इसलिए जीवन बीमा की कमी-पूर्ति लागू नहीं होती।"
    )
    provider_available = provider["provider_quality_breakdown"]["data_availability_score"]
    resilience_score_text = (
        f"{resilience['score']:.2f}" if resilience["score"] is not None else "unavailable"
    )
    provider_score_text = (
        f"{provider['provider_quality_score']:.2f}"
        if provider["provider_quality_score"] is not None
        else "unavailable"
    )
    resilience_ratio_text = (
        f"{resilience['debt_to_income_ratio']:.0%}"
        if resilience["debt_to_income_ratio"] is not None
        else "unavailable"
    )
    risk_appetite = str(user.get("risk_appetite") or "Medium")
    risk_appetite_hi = {"Low": "कम", "Medium": "मध्यम", "High": "उच्च"}.get(
        risk_appetite, "मध्यम"
    )
    affordability_band_hi = {
        "Affordable": "वहनीय",
        "Very comfortable": "बहुत सहज",
        "Comfortable": "सहज",
        "Manageable": "प्रबंधनीय",
        "Stretching": "बजट पर दबाव",
        "At budget limit": "बजट सीमा पर",
        "Over budget": "बजट से अधिक",
        "High Burden": "अधिक वित्तीय भार",
        "Very High Burden": "बहुत अधिक वित्तीय भार",
        "Within budget": "बजट के भीतर",
        "Over budget": "बजट से अधिक",
    }.get(affordability_band, "उपलब्ध नहीं")
    severity_hi = {
        "None reported": "कोई स्थिति नहीं बताई गई",
        "Moderate": "मध्यम",
        "High": "उच्च",
        "Critical": "गंभीर",
    }.get(medical["severity_label"], "उपलब्ध नहीं")
    confidence_hi = {
        "High Confidence": "उच्च विश्वास",
        "Medium Confidence": "मध्यम विश्वास",
        "Low Confidence": "कम विश्वास",
    }.get(confidence["confidence_label"], "कम विश्वास")
    liabilities_source_hi = (
        "मासिक EMI से अनुमानित" if hlv_info["loan_liability_estimated"]
        else "बताई गई"
    )
    living_cost_source = (
        "estimated from income" if hlv_info["monthly_expenses_estimated"]
        else "based on profile expenses"
    )
    education_current = hlv_info["current_education_cost_per_child"]
    education_projected = hlv_info["projected_education_cost_per_child"]
    education_years = int(hlv_info["education_years"])
    definition = str(policy.get("policy_definition") or "")
    definition_text = f"{definition} " if definition else ""
    affordability_ratio_text = (
        f"{affordability_ratio:.0%}" if affordability_ratio is not None else "unavailable"
    )
    affordability_score_text = (
        f"{affordability_score:.2f}" if affordability_score is not None else "unavailable"
    )
    english = (
        f"{definition_text}Goal matched: {goal} ({classification.confidence:.0%} classification confidence). "
        f"Profile suitability score is {profile_score:.2f}; your {risk_appetite.lower()} stated risk preference "
        "and available household/profile details were considered. "
        f"Annual premium is {affordability_ratio_text} of {affordability_basis}. "
        f"Calculated Human Life Value need after existing life cover is ₹{net_hlv:,.0f}; "
        f"the remaining reported life coverage gap is {gap_text}. {closure_text} "
        f"Affordability score is {affordability_score_text} ({affordability_band}); "
        f"financial resilience score is {resilience_score_text} "
        f"(debt-to-income ratio: {resilience_ratio_text}). "
        f"Medical severity: {medical['severity_label']} (score {medical['score']:.2f}); "
        f"{medical['medical_explanation']} "
        f"The assessment considered {dependents} dependents and ₹{liabilities:,.0f} {liabilities_source} loan liabilities. "
        f"Provider quality score is {provider_score_text}; "
        f"{provider_available:.0%} of provider-quality inputs are available. "
        f"Product safety score is {risk_score:.2f}. "
        f"HLV assumptions use {assumptions['living_inflation_rate']:.0%} living-cost and "
        f"{assumptions['education_inflation_rate']:.0%} education inflation; living costs are projected "
        f"over a maximum {MAX_HLV_HORIZON_YEARS}-year advisory horizon (this profile: {horizon} years, {living_cost_source}). "
        f"Education cost per child is projected from ₹{education_current:,.0f} to ₹{education_projected:,.0f} "
        f"over {education_years} years. "
        f"Recommendation confidence: {confidence['confidence_label']} "
        f"({confidence['confidence_score']:.0%})."
    )
    hindi = (
        f"मेल खाता लक्ष्य: {goal_hi} (वर्गीकरण विश्वास {classification.confidence:.0%})। "
        f"प्रोफ़ाइल उपयुक्तता स्कोर {profile_score:.2f} है; आपकी बताई गई {risk_appetite_hi} जोखिम प्राथमिकता "
        "और उपलब्ध घरेलू/प्रोफ़ाइल जानकारी को शामिल किया गया। "
        f"वार्षिक प्रीमियम और बताई गई वित्तीय क्षमता का अनुपात {affordability_ratio_text} है। "
        f"मौजूदा जीवन बीमा घटाने के बाद गणना की गई मानव जीवन मूल्य आवश्यकता ₹{net_hlv:,.0f} है; "
        f"जीवन बीमा की शेष कमी {gap_text} है। {closure_hi} "
        f"वहनीयता स्कोर {affordability_score_text} ({affordability_band_hi}) और "
        f"वित्तीय लचीलापन स्कोर {resilience_score_text} है। "
        f"ऋण-आय अनुपात {resilience_ratio_text} है। "
        f"चिकित्सा गंभीरता: {severity_hi} (स्कोर {medical['score']:.2f})। "
        f"{medical['medical_explanation_hindi']} "
        f"आकलन में {dependents} आश्रितों और ₹{liabilities:,.0f} की {liabilities_source_hi} ऋण देनदारियों को शामिल किया गया। "
        f"बीमाकर्ता गुणवत्ता स्कोर {provider_score_text} है; "
        f"गुणवत्ता के {provider_available:.0%} इनपुट उपलब्ध हैं। "
        f"उत्पाद सुरक्षा स्कोर {risk_score:.2f} है। "
        f"HLV में जीवन-यापन महँगाई {assumptions['living_inflation_rate']:.0%} और "
        f"शिक्षा महँगाई {assumptions['education_inflation_rate']:.0%} मानी गई है; "
        f"जीवन-यापन खर्च अधिकतम {MAX_HLV_HORIZON_YEARS} वर्षों तक अनुमानित हैं। "
        f"प्रति बच्चे की शिक्षा लागत ₹{education_current:,.0f} से ₹{education_projected:,.0f} "
        f"({education_years} वर्षों में) अनुमानित है। "
        f"सिफारिश विश्वास: {confidence_hi} ({confidence['confidence_score']:.0%})।"
    )
    return english, hindi


def recommend(
    user: dict[str, Any],
    policies: list[dict[str, Any]],
    top_k: int = 10,
    category_override: str | None = None,
    subcategory_override: str | None = None,
    annual_budget: float | None = None,
    required_coverage: float | None = None,
    strict_subcategory: bool = False,
) -> list[RecommendationScore]:
    hlv_info = calculate_advanced_hlv(user)
    required_hlv = hlv_info["total_requirement"]
    net_hlv = hlv_info["net_hlv"]
    coverage_gap = CoverageGapService.calculate(
        required_hlv,
        float(user.get("existing_life_cover") or 0.0),
    )
    budget_info = calculate_affordability_and_budget(user)
    classification = (
        GoalClassification(category_override, subcategory_override, 1.0)
        if category_override
        else GoalClassificationService().classify(
            str(user.get("insurance_goals") or ""),
            user,
        )
    )
    candidates = _filter_candidates(
        policies,
        classification.category,
        classification.subcategory,
        user,
        strict_subcategory,
    )
    if not classification.category:
        return []
    resilience = FinancialResilienceService.assess(user)
    medical = MedicalSeverityService.assess(user)
    dependency = DependencyScoreService.score(user)
    category_key = str(classification.category or "").casefold()
    dependent_count = int(dependency["total_dependents"])
    required_policy_coverage = (
        required_coverage if required_coverage is not None
        else net_hlv if category_key == "life insurance"
        else 1_000_000.0 if category_key == "health insurance" and dependent_count > 0
        else 500_000.0 if category_key == "health insurance"
        else None
    )
    if annual_budget is not None:
        budget_info["insurance_budget"] = round(annual_budget, 2)
    max_candidate_coverage = max(
        (float(policy.get("coverage") or 0) for policy in candidates),
        default=0.0,
    )

    ranked: list[tuple[float, RecommendationScore]] = []
    for policy in candidates:
        premium = float(policy.get("premium") or 0.0)
        coverage = float(policy.get("coverage") or 0.0)
        csr = policy.get("claim_settlement_ratio")
        policy_category = str(policy.get("category") or "")
        is_business_goal = classification.category in {"SME Insurance", "Corporate Insurance"}
        is_business_category = policy_category in {
            "SME Insurance", "Corporate Insurance", "Health Insurance",
            "Motor Insurance", "Property Insurance",
        }
        goal_matches = (
            classification.category is not None
            and (
                policy_category.casefold() == classification.category.casefold()
                or (
                    is_business_goal
                    and is_business_category
                )
            )
        )
        if not classification.subcategory:
            goal_matches = goal_matches and classification.category is not None
        goal_score = classification.confidence if goal_matches else 0.0

        profile_score = compute_profile_score(
            user, policy, net_hlv, budget_info["disposable_surplus"]
        )
        hlv_score = compute_hlv_adequacy_score(
            policy,
            required_policy_coverage if category_key == "life insurance" else required_hlv,
        )
        gap_score = CoverageGapService.score(coverage_gap, policy)
        affordability_result = AffordabilityService.assess_budget(
            premium,
            annual_budget if annual_budget is not None else budget_info["insurance_budget"],
        )
        affordability_score = (
            float(affordability_result["score"]) / 100.0
            if affordability_result["score"] is not None
            else None
        )
        affordability_band = str(affordability_result["category"])
        provider = ProviderQualityService.assess(policy)
        risk_result = assess_policy_risk(
            policy,
            PolicyRiskRequest(
                policy_id=int(policy["id"]),
                annual_income=user.get("annual_income"),
                monthly_expenses=user.get("monthly_expenses"),
                outstanding_loans=user.get("outstanding_loans"),
                age=user.get("age"),
            ),
        )
        safety_score = max(0.0, min(1.0, 1.0 - risk_result.overall_score / 100.0))
        coverage_quality_score = (
            min(1.0, coverage / required_policy_coverage)
            if required_policy_coverage and required_policy_coverage > 0
            else min(1.0, coverage / max_candidate_coverage)
            if max_candidate_coverage > 0 and coverage > 0
            else None
        )
        claim_settlement_score = (
            max(0.0, min(1.0, float(csr) / 100.0))
            if csr is not None else None
        )
        suitability = SuitabilityService.assess(
            user, policy, required_policy_coverage, affordability_result
        )
        disease_match = suitability["breakdown"]["disease_match"]
        medical_alignment_score = (
            float(disease_match) / 100.0
            if policy_category.casefold() == "health insurance" and disease_match is not None
            else None
        )
        ranking = PolicyRankingService.score(
            goal_alignment=goal_score,
            profile_suitability=profile_score,
            hlv_adequacy=hlv_score if category_key == "life insurance" else None,
            coverage_gap_closure=gap_score,
            affordability=affordability_score,
            financial_resilience=resilience["score"],
            medical_alignment=medical_alignment_score,
            dependency_impact=(
                float(dependency["dependency_score"])
                if category_key in {"life insurance", "health insurance"}
                else None
            ),
            provider_quality=provider["provider_quality_score"],
            product_safety=safety_score,
        )
        overall_score = float(ranking["score"])
        confidence = ConfidenceScoreService.assess(
            user,
            classification.confidence,
            provider["provider_quality_breakdown"]["data_availability_score"],
        )
        displayed_components = ranking["breakdown"]
        content_score = round(overall_score, 4)
        coverage_gap_closed_percentage = (
            min(1.0, coverage / coverage_gap)
            if CoverageGapService.is_life_cover(policy) and coverage_gap > 0
            else 0.0 if CoverageGapService.is_life_cover(policy)
            else None
        )
        explanation_en, explanation_hi = _build_explanations(
            classification,
            hlv_info,
            coverage_gap,
            coverage_gap_closed_percentage,
            affordability_score,
            affordability_band,
            resilience,
            medical,
            dependency,
            provider,
            confidence,
            safety_score,
            float(suitability["score"] or 0.0) / 100.0,
            user,
            policy,
            affordability_result["premium_ratio"],
            "your stated annual budget" if annual_budget is not None else "your estimated annual insurance budget",
        )
        weighted_factors = ", ".join(
            f"{key.replace('_', ' ')} "
            f"{value:.2f}×{RANKING_WEIGHTS[key]:.0%}"
            if value is not None else
            f"{key.replace('_', ' ')} unavailable×{RANKING_WEIGHTS[key]:.0%}"
            for key, value in ranking["breakdown"].items()
        )
        ranking_explanation = (
            f" Advisory score: {overall_score:.1%}. Fixed weighted components "
            f"(normalized score × weight): {weighted_factors}. "
            "Unavailable component data contributes zero; the breakdown identifies it as unavailable."
        )
        explanation_en += ranking_explanation
        explanation_hi += (
            f" सलाहकारी स्कोर {overall_score:.1%} है। इसमें लक्ष्य अनुरूपता, प्रोफ़ाइल उपयुक्तता, "
            "कवरेज, भुगतान क्षमता, वित्तीय लचीलापन, चिकित्सा अनुरूपता, परिवार की निर्भरता "
            "और प्रदाता गुणवत्ता शामिल हैं।"
        )
        recommendation_confidence = RecommendationConfidenceService.assess({
            "goal_alignment_score": goal_score,
            "profile_suitability_score": profile_score,
            "hlv_adequacy_score": hlv_score if category_key == "life insurance" else None,
            "coverage_gap_score": gap_score,
            "affordability_score": affordability_score,
            "medical_alignment_score": medical_alignment_score,
            "provider_quality_score": provider["provider_quality_score"],
            "product_safety_score": safety_score,
        })
        rec_item = RecommendationScore(
            policy_id=int(policy["id"]),
            policy_name=str(policy.get("policy_name") or ""),
            provider=str(policy.get("provider") or ""),
            category=policy_category,
            subcategory=policy.get("subcategory"),
            premium=premium,
            coverage=coverage,
            claim_settlement_ratio=float(csr) if csr is not None else None,
            waiting_period_days=policy.get("waiting_period_days"),
            network_hospitals=policy.get("network_hospitals"),
            copay_percentage=policy.get("copay_percentage"),
            room_rent_limit_percentage=policy.get("room_rent_limit_percentage"),
            restoration_benefit=policy.get("restoration_benefit"),
            no_claim_bonus=policy.get("no_claim_bonus"),
            customer_service_score=policy.get("customer_service_score"),
            premium_paying_term_years=policy.get("premium_paying_term_years"),
            policy_term_years=policy.get("policy_term_years"),
            maturity_benefit=policy.get("maturity_benefit"),
            death_benefit=policy.get("death_benefit"),
            tax_benefit=policy.get("tax_benefit"),
            policy_definition=policy.get("policy_definition"),
            target_audience=policy.get("target_audience"),
            benefits=policy.get("benefits"),
            eligibility_criteria=policy.get("eligibility_criteria"),
            description=policy.get("description"),
            exclusions=policy.get("exclusions"),
            coverage_details=policy.get("coverage_details"),
            covered_conditions=policy.get("covered_conditions"),
            riders=policy.get("riders"),
            min_entry_age=policy.get("min_entry_age"),
            max_entry_age=policy.get("max_entry_age"),
            family_coverage=policy.get("family_coverage"),
            affordability_score=affordability_score,
            affordability_band=affordability_band,
            hlv_target=net_hlv,
            required_hlv=required_hlv,
            coverage_gap=coverage_gap,
            coverage_gap_closed_percentage=coverage_gap_closed_percentage,
            disposable_surplus=budget_info["disposable_surplus"],
            insurance_budget=budget_info["insurance_budget"],
            content_score=content_score,
            final_score=content_score,
            overall_score=overall_score,
            score_breakdown=ranking["breakdown"],
            suitability_score=(
                float(suitability["score"]) / 100.0
                if suitability["score"] is not None else None
            ),
            suitability_breakdown={
                key: float(value) / 100.0 if value is not None else None
                for key, value in suitability["breakdown"].items()
            },
            risk_safety_score=safety_score,
            coverage_quality_score=coverage_quality_score,
            claim_settlement_score=claim_settlement_score,
            goal_alignment_score=goal_score,
            profile_suitability_score=profile_score,
            hlv_adequacy_score=hlv_score if category_key == "life insurance" else None,
            coverage_gap_score=gap_score,
            financial_resilience_score=resilience["score"],
            financial_resilience_breakdown=resilience,
            medical_risk_score=medical["score"],
            medical_alignment_score=medical_alignment_score,
            medical_severity_score=medical["score"],
            severity_label=medical["severity_label"],
            medical_explanation=medical["medical_explanation"],
            medical_explanation_hindi=medical["medical_explanation_hindi"],
            dependency_score=dependency["dependency_score"],
            total_dependents=dependency["total_dependents"],
            provider_quality_score=provider["provider_quality_score"],
            provider_quality_breakdown=provider["provider_quality_breakdown"],
            insurer_reliability_score=provider["provider_quality_score"],
            product_safety_score=safety_score,
            confidence_score=confidence["confidence_score"],
            confidence_label=confidence["confidence_label"],
            confidence_breakdown=confidence["confidence_breakdown"],
            recommendation_confidence=recommendation_confidence["recommendation_confidence"],
            recommendation_confidence_label=recommendation_confidence["recommendation_confidence_label"],
            recommendation_confidence_components=recommendation_confidence["recommendation_confidence_components"],
            explanation_factors=displayed_components,
            policy_risk_score=risk_result.overall_score / 100.0,
            policy_risk_label=risk_result.overall_label,
            explanation=explanation_en,
            explanation_hindi=explanation_hi,
        )
        ranked.append((overall_score, rec_item))

    ranked.sort(key=lambda item: (-item[0], item[1].premium))
    return [recommendation for _, recommendation in ranked[:top_k]]
