from fastapi import APIRouter, Depends, Query

from app.api.deps import get_current_active_user
from app.recommender import calculate_advanced_hlv
from app.services.coverage_gap import CoverageGapService
from app.services.scoring.insurance_health_score import InsuranceHealthScoreService


router = APIRouter(prefix="/api/insurance-health", tags=["Insurance Health"])


@router.get("")
async def get_insurance_health(
    retirement_gap: float | None = Query(None, ge=0),
    current_user: dict = Depends(get_current_active_user),
):
    hlv = calculate_advanced_hlv(current_user)
    required_hlv = float(hlv["total_requirement"])
    existing_life = float(current_user.get("existing_life_cover") or 0)
    health_target = CoverageGapService.health_cover_target(current_user)
    existing_health = float(current_user.get("existing_health_cover") or 0)
    life_gap = CoverageGapService.calculate(required_hlv, existing_life)
    health_gap = CoverageGapService.calculate(health_target, existing_health)
    result = InsuranceHealthScoreService.assess(
        current_user,
        hlv,
        health_target,
        retirement_gap=retirement_gap,
        life_coverage_gap=life_gap,
        health_coverage_gap=health_gap,
    )
    result["required_hlv"] = required_hlv
    result["coverage_gaps"] = {
        "life": life_gap,
        "health": health_gap,
    }
    result["hlv_breakdown"] = hlv
    result["score_scope"] = (
        "Readiness indicator based on the existing local HLV and coverage calculations. "
        "Retirement score is unavailable unless a retirement gap is supplied."
    )
    return result
