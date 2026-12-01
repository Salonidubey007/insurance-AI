from pydantic import BaseModel, Field


class FamilyImpactRequest(BaseModel):
    scenario_b_total_coverage: float | None = Field(None, ge=0)
