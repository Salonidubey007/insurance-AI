from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from typing import Any

from app import csv_store
from app.api.deps import get_current_active_user
from app.api.recommendations import get_recommendations
from app.schemas.recommendation import RecommendationRequest
from app.schemas.simulation import FamilyImpactRequest
from app.services.simulation.family_impact import FamilyImpactService
from app.services.life_events import LifeEventPlanningService
from app.services.digital_twin import InsuranceDigitalTwin


router = APIRouter(prefix="/api/simulations", tags=["Insurance Simulations"])


class LifeEventRequest(BaseModel):
    event_type: str = Field(..., description="E.g. marriage, child_birth, home_purchase, retirement, business_startup, job_change, relocation")
    parameters: dict[str, Any] = Field(default_factory=dict)


@router.post("/family-impact")
async def simulate_family_impact(
    request: FamilyImpactRequest,
    current_user: dict = Depends(get_current_active_user),
):
    recommendation = await get_recommendations(
        RecommendationRequest(top_k=10),
        current_user,
    )
    result = FamilyImpactService.simulate(
        current_user,
        recommendation,
        request.scenario_b_total_coverage,
    )
    csv_store.add_impact_simulation(
        int(current_user["id"]),
        result,
    )
    return result


@router.post("/life-events")
async def simulate_life_event(
    request: LifeEventRequest,
    current_user: dict = Depends(get_current_active_user),
):
    return LifeEventPlanningService.simulate_event(
        current_user,
        request.event_type,
        request.parameters,
    )


@router.get("/digital-twin")
async def simulate_digital_twin(
    current_user: dict = Depends(get_current_active_user),
):
    return InsuranceDigitalTwin.simulate(current_user)
