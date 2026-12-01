from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from app import csv_store
from app.schemas.recommendation import (
    LifeEstimateRequest,
    RecommendationRequest,
    RecommendationResponse,
)
from app.api.deps import get_current_active_user
from app.recommender import (
    SCORING_WEIGHTS,
    recommend,
    calculate_advanced_hlv,
    calculate_affordability_and_budget
)
from app.services.coverage_gap import CoverageGapService
from app.services.confidence_score import CONFIDENCE_WEIGHTS
from app.services.goal_classification import GoalClassificationService
from app.services.inflation import InflationService
from app.services.profile_risk import ProfileRiskAssessmentService
from app.services.audit.recommendation_audit import RecommendationAuditService
from app.services.recommendation_confidence import RecommendationConfidenceService

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])


@router.get("/assumptions")
async def get_advisory_assumptions():
    return InflationService().assumptions()


@router.post("/estimate/life")
async def estimate_life_cover(
    request: LifeEstimateRequest,
    current_user: dict = Depends(get_current_active_user),
):
    profile = dict(current_user)
    profile.update(request.model_dump())
    hlv = calculate_advanced_hlv(profile)
    budget = calculate_affordability_and_budget(profile)
    existing_cover = float(profile.get("existing_life_cover") or 0)
    return {
        "required_cover": hlv["net_hlv"],
        "total_requirement": hlv["total_requirement"],
        "existing_cover": existing_cover,
        "coverage_gap": CoverageGapService.calculate(
            hlv["total_requirement"], existing_cover
        ),
        "hlv_breakdown": hlv,
        "disposable_surplus": budget["disposable_surplus"],
        "estimated_annual_budget": budget["insurance_budget"],
        "inflation_assumptions": InflationService().assumptions(),
    }


@router.post("/classify-goal")
async def classify_goal(payload: dict):
    goal = payload.get("goal")
    if goal is not None and not isinstance(goal, str):
        raise HTTPException(status_code=422, detail="goal must be a string")
    return GoalClassificationService().classify_dict(goal)


@router.post("", response_model=RecommendationResponse)
async def get_recommendations(
    request: RecommendationRequest,
    current_user: dict = Depends(get_current_active_user),
):
    user_id = current_user["id"]
    recommendations = recommend(
        user=current_user,
        policies=csv_store.list_policies(),
        top_k=request.top_k,
    )

    hlv_info = calculate_advanced_hlv(current_user)
    surplus_info = calculate_affordability_and_budget(current_user)

    existing_life = float(current_user.get("existing_life_cover") or 0.0)
    existing_health = float(current_user.get("existing_health_cover") or 0.0)

    # Standard health cover guideline: ₹10L for metro/urban individual/family
    target_health = CoverageGapService.health_cover_target(current_user)
    coverage_gap = CoverageGapService.calculate(hlv_info["total_requirement"], existing_life)
    life_gap = max(0.0, coverage_gap)
    health_gap = max(0.0, target_health - existing_health)
    breakdown = {
        key: value
        for key, value in hlv_info.items()
        if key in {
            "living_cost_corpus", "education_corpus", "loan_liability_corpus",
            "emergency_corpus", "existing_life_cover", "total_requirement", "net_hlv",
            "current_education_cost_per_child", "projected_education_cost_per_child",
            "education_years", "years_to_retirement", "effective_living_cost_horizon_years",
            "monthly_expenses_estimated", "loan_liability_estimated",
        }
    }

    generated_at = datetime.now(timezone.utc)
    inflation_assumptions = InflationService().assumptions()
    recommendation_confidences = [
        item.recommendation_confidence
        for item in recommendations
        if item.recommendation_confidence is not None
    ]
    response = RecommendationResponse(
        user_id=user_id,
        hlv=hlv_info["net_hlv"],
        disposable_surplus=surplus_info["disposable_surplus"],
        insurance_budget=surplus_info["insurance_budget"],
        existing_life_gap=life_gap,
        existing_health_gap=health_gap,
        required_hlv=hlv_info["total_requirement"],
        coverage_gap=coverage_gap,
        hlv_breakdown=breakdown,
        inflation_assumptions=inflation_assumptions,
        goal_classification=GoalClassificationService().classify_dict(
            str(current_user.get("insurance_goals") or ""),
            current_user,
        ),
        scoring_weights=SCORING_WEIGHTS,
        confidence_formula=CONFIDENCE_WEIGHTS,
        recommendation_confidence_formula=RecommendationConfidenceService.WEIGHTS,
        profile_risk=ProfileRiskAssessmentService.assess(current_user),
        why_recommended=[
            {
                "policy_id": item.policy_id,
                "reason": item.explanation,
                "factors": list(item.score_breakdown),
            }
            for item in recommendations
        ],
        factors_used=sorted({
            factor for item in recommendations for factor in item.score_breakdown
        }),
        assumptions_used=inflation_assumptions,
        last_updated=generated_at,
        confidence_score=(
            round(sum(recommendation_confidences) / len(recommendation_confidences), 4)
            if recommendation_confidences else None
        ),
        recommendations=recommendations,
        generated_at=generated_at,
    )
    RecommendationAuditService.record(current_user, response)
    return response
