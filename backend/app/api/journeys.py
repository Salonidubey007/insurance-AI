from typing import Literal
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app import csv_store
from app.api.deps import get_current_active_user
from app.recommender import recommend
from app.services.audit.recommendation_audit import RecommendationAuditService
from app.services.inflation import InflationService


router = APIRouter(prefix="/api/journeys", tags=["Insurance Journeys"])

CATEGORY_GOALS = {
    "health": "health insurance",
    "life": "life insurance",
    "motor": "motor insurance",
    "travel": "travel insurance",
    "property": "property insurance",
    "sme": "sme insurance",
    "corporate": "corporate insurance",
}


class JourneyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    policy_id: int | None = Field(None, gt=0)
    annual_budget: float | None = Field(None, ge=0)
    coverage_amount: float | None = Field(None, ge=0)
    age: int | None = Field(None, ge=18, le=120)
    height_cm: float | None = Field(None, ge=50, le=250)
    weight_kg: float | None = Field(None, ge=10, le=500)
    smoker: bool | None = None
    alcohol_use: bool | None = None
    annual_income: float | None = Field(None, ge=0)
    outstanding_loans: float | None = Field(None, ge=0)
    existing_life_cover: float | None = Field(None, ge=0)
    dependents: int | None = Field(None, ge=0, le=20)
    future_goal: Literal["Education", "Marriage", "Retirement", "Income Replacement"] | None = None
    term_years: int | None = Field(None, ge=1, le=60)
    coverage_type: Literal[
        "Individual", "Family Floater", "Senior Citizen",
        "Critical Illness", "Top-Up", "Super Top-Up",
    ] | None = None
    adults: int | None = Field(None, ge=1, le=10)
    children: int | None = Field(None, ge=0, le=10)
    parents: int | None = Field(None, ge=0, le=10)
    medical_conditions: list[str] | None = Field(None, max_length=12)
    surgeries: str | None = Field(None, max_length=2000)
    hospitalizations: str | None = Field(None, max_length=2000)
    vehicle_type: Literal["Car", "Bike", "Commercial Vehicle", "EV"] | None = None
    manufacturer: str | None = Field(None, max_length=100)
    model: str | None = Field(None, max_length=100)
    variant: str | None = Field(None, max_length=100)
    purchase_year: int | None = Field(None, ge=1900, le=2100)
    existing_policy: str | None = Field(None, max_length=2000)
    claim_history: Literal["No Claims", "One Claim", "Multiple Claims"] | None = None
    usage: Literal["Personal", "Commute", "Commercial"] | None = None
    add_ons: list[str] | None = Field(None, max_length=12)
    destination: str | None = Field(None, max_length=120)
    purpose: Literal["Vacation", "Education", "Business"] | None = None
    duration_days: int | None = Field(None, ge=1, le=365)
    travelers: int | None = Field(None, ge=1, le=50)
    traveler_ages: list[int] | None = Field(None, max_length=50)
    frequency: Literal["Single Trip", "Multi Trip"] | None = None
    property_type: Literal["Home", "Apartment", "Commercial", "Warehouse"] | None = None
    property_value: float | None = Field(None, ge=0)
    contents_value: float | None = Field(None, ge=0)
    construction_type: Literal["Concrete", "Brick", "Wood", "Mixed"] | None = None
    ownership_type: Literal["Owner", "Tenant", "Lender"] | None = None
    location_risk: list[str] | None = Field(None, max_length=5)
    business_type: str | None = Field(None, max_length=120)
    industry_type: str | None = Field(None, max_length=120)
    annual_turnover: float | None = Field(None, ge=0)
    employee_count: int | None = Field(None, ge=0, le=1_000_000)
    business_assets: float | None = Field(None, ge=0)
    fleet_size: int | None = Field(None, ge=0, le=100_000)
    locations: str | None = Field(None, max_length=2000)
    payroll: float | None = Field(None, ge=0)
    existing_benefits: str | None = Field(None, max_length=2000)
    risk_exposure: str | None = Field(None, max_length=200)


SUBCATEGORY_BY_INPUT = {
    "health": {
        "Individual": "Individual Health",
        "Family Floater": "Family Floater",
        "Senior Citizen": "Senior Citizen Health",
        "Critical Illness": "Critical Illness",
        "Top-Up": "Super Top-Up",
        "Super Top-Up": "Super Top-Up",
    },
    "life": {
        "Education": "Child Plan",
        "Marriage": "Child Plan",
        "Retirement": "Retirement Plan",
        "Income Replacement": "Term Life",
    },
    "motor": {
        "Car": "Car Insurance",
        "Bike": "Bike Insurance",
        "EV": "EV Insurance",
    },
    "travel": {
        "Education": "Student Travel",
        "Vacation": "Single Trip",
        "Business": "Single Trip",
        "Single Trip": "Single Trip",
        "Multi Trip": "Multi Trip",
    },
    "property": {
        "Home": "Home Insurance",
        "Apartment": "Home Insurance",
        "Commercial": "Fire Insurance",
        "Warehouse": "Fire Insurance",
    },
    "corporate": {
        "People": "Group Health Insurance",
        "Group Health": "Group Health Insurance",
        "Group Life": "Group Life Insurance",
        "Property": "Fire Insurance",
        "Cyber": "Cyber Insurance",
        "Directors & Officers": "Directors & Officers Liability",
        "Employee Compensation": "Employee Compensation",
    },
}

MEDICAL_FIELDS = {
    "diabetes": "diabetes",
    "hypertension": "hypertension",
    "heart disease": "heart_disease",
    "asthma": "asthma",
    "cancer": "cancer_history",
    "kidney disease": "kidney_disease",
    "stroke": "stroke_history",
}


@router.post("/{category}")
async def submit_journey(
    category: str,
    journey: JourneyRequest,
    current_user: dict = Depends(get_current_active_user),
):
    category_key = category.strip().casefold()
    if category_key not in CATEGORY_GOALS:
        raise HTTPException(status_code=404, detail="Unknown insurance journey")

    journey_data = journey.model_dump(exclude_unset=True)
    selected_policy = None
    if journey.policy_id is not None:
        selected_policy = csv_store.get_policy(journey.policy_id)
        if selected_policy is None or not selected_policy.get("is_active", True):
            raise HTTPException(status_code=404, detail="Selected policy not found")
        allowed_categories = {
            "sme": {"sme insurance", "health insurance", "motor insurance", "property insurance"},
            "corporate": {"corporate insurance", "health insurance", "property insurance"},
        }.get(category_key, {CATEGORY_GOALS[category_key]})
        if selected_policy["category"].casefold() not in allowed_categories:
            raise HTTPException(status_code=422, detail="Selected policy does not match this journey")

    profile = dict(current_user)
    profile["insurance_goals"] = CATEGORY_GOALS[category_key]
    if journey.age is not None:
        profile["age"] = journey.age
    if journey.smoker is not None:
        profile["smoker"] = journey.smoker
    if journey.alcohol_use is not None:
        profile["alcohol_use"] = journey.alcohol_use
    if journey.height_cm and journey.weight_kg:
        profile["bmi"] = round(journey.weight_kg / (journey.height_cm / 100) ** 2, 2)
    if journey.annual_income is not None:
        profile["annual_income"] = journey.annual_income
    if journey.outstanding_loans is not None:
        profile["outstanding_loans"] = journey.outstanding_loans
    if journey.existing_life_cover is not None:
        profile["existing_life_cover"] = journey.existing_life_cover

    if category_key == "health":
        if journey.children is not None:
            profile["children_count"] = journey.children
        if journey.parents is not None:
            profile["parent_dependents"] = journey.parents
        if journey.adults is not None:
            profile["spouse_count"] = min(1, max(0, journey.adults - 1))
        if journey.dependents is not None:
            profile["dependents"] = journey.dependents
        if journey.medical_conditions is not None:
            conditions = [value.strip() for value in journey.medical_conditions if value.strip()]
            profile["medical_conditions"] = ", ".join(conditions)
            for label, field in MEDICAL_FIELDS.items():
                profile[field] = any(label in condition.casefold() for condition in conditions)
    elif category_key == "life":
        if journey.dependents is not None:
            profile.update({
                "spouse_count": 0,
                "children_count": 0,
                "parent_dependents": 0,
                "dependents": journey.dependents,
            })
    elif category_key == "property":
        if journey.property_value is not None or journey.contents_value is not None:
            journey_data["coverage_amount"] = (
                (journey.property_value or 0) + (journey.contents_value or 0)
            )
    elif category_key == "sme":
        for field in ("industry_type", "annual_turnover", "employee_count", "business_assets", "fleet_size"):
            value = getattr(journey, field)
            if value is not None:
                profile[field] = value
        if journey.locations or journey.business_type:
            profile["business_location"] = journey.locations or journey.business_type
    elif category_key == "corporate":
        if journey.employee_count is not None:
            profile["employee_count"] = journey.employee_count
        if journey.existing_benefits:
            profile["existing_corporate_benefits"] = journey.existing_benefits
        if journey.locations:
            profile["business_location"] = journey.locations
        if journey.payroll is not None:
            profile["annual_payroll"] = journey.payroll

    preferred_subcategory = selected_policy.get("subcategory") if selected_policy else None
    if preferred_subcategory is None:
        selector = journey.coverage_type if category_key == "health" else journey.vehicle_type
        selector = selector or journey.frequency if category_key == "travel" else selector
        selector = journey.property_type if category_key == "property" else selector
        selector = journey.risk_exposure if category_key == "corporate" else selector
        selector = journey.future_goal if category_key == "life" else selector
        preferred_subcategory = SUBCATEGORY_BY_INPUT.get(category_key, {}).get(selector or "")

    required_coverage = journey_data.get("coverage_amount")
    if category_key == "property":
        required_coverage = journey_data.get("coverage_amount")
    if category_key in {"sme", "corporate"} and selected_policy:
        category = selected_policy["category"]
    else:
        category = CATEGORY_GOALS[category_key]

    recommendations = recommend(
        user=profile,
        policies=csv_store.list_policies(),
        top_k=20,
        category_override=category,
        subcategory_override=preferred_subcategory,
        annual_budget=journey.annual_budget,
        required_coverage=required_coverage,
        strict_subcategory=preferred_subcategory is not None,
    )
    RecommendationAuditService.record_scores(
        profile,
        recommendations,
        datetime.now(timezone.utc).isoformat(),
        inflation_assumptions=InflationService().assumptions(),
    )
    return {
        "category": category_key,
        "journey": journey_data,
        "recommendations": recommendations,
    }


@router.get("/roadmap")
async def get_protection_roadmap(
    current_user: dict = Depends(get_current_active_user),
):
    from app.services.digital_twin import PersonalizedProtectionRoadmap
    return PersonalizedProtectionRoadmap.generate(current_user)

