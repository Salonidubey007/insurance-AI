from fastapi import APIRouter, Depends, HTTPException
from app import csv_store
from app.schemas.risk import PolicyRiskRequest, PolicyRiskResult
from app.schemas.advisory import ProfileRiskResult
from app.risk_engine import assess_policy_risk
from app.api.deps import get_current_active_user
from app.services.profile_risk import ProfileRiskAssessmentService
from app.services.affordability import AffordabilityService

router = APIRouter(prefix="/api/risk", tags=["Risk Assessment"])


@router.get("/profile", response_model=ProfileRiskResult)
async def assess_profile_risk(
    current_user: dict = Depends(get_current_active_user),
):
    """Assess declared health, lifestyle, family-history, and occupation factors."""
    return ProfileRiskAssessmentService.assess(current_user)


@router.get("/affordability/{policy_id}")
async def assess_policy_affordability(
    policy_id: int,
    current_user: dict = Depends(get_current_active_user),
):
    policy = csv_store.get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    if not policy.get("is_active", True):
        raise HTTPException(status_code=400, detail="Policy is no longer active")
    result = AffordabilityService.assess(
        float(policy.get("premium") or 0), current_user.get("annual_income")
    )
    return {
        "policy_id": policy_id,
        "annual_premium": policy.get("premium"),
        "annual_income": current_user.get("annual_income"),
        **result,
    }


@router.post("/assess", response_model=PolicyRiskResult)
async def assess(
    request: PolicyRiskRequest,
    current_user: dict = Depends(get_current_active_user),
):
    """
    Assess the risk of buying a specific policy.

    Send a policy_id and optionally your income details.
    Returns a 0–100 risk score, Low/Medium/High label,
    individual risk factors, and a plain-English verdict.
    """
    # Fetch the policy from CSV store
    policy = csv_store.get_policy(request.policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    if not policy.get("is_active", True):
        raise HTTPException(status_code=400, detail="Policy is no longer active")

    # Use logged-in user's income if not provided in request
    if request.annual_income is None:
        request = request.model_copy(update={
            "annual_income": current_user.get("annual_income"),
            "monthly_expenses": current_user.get("monthly_expenses"),
            "outstanding_loans": current_user.get("outstanding_loans"),
            "age": current_user.get("age"),
        })

    return assess_policy_risk(policy, request)
