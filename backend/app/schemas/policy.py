from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class PolicyBase(BaseModel):
    policy_name: str
    provider: str
    category: str
    subcategory: Optional[str] = None
    premium: float = Field(..., gt=0)
    coverage: float = Field(..., gt=0)

class PolicyCreate(PolicyBase):
    company_id: Optional[int] = Field(None, gt=0)
    claim_settlement_ratio: Optional[float] = Field(None, ge=0, le=100)
    network_hospitals: Optional[int] = Field(None, ge=0)
    waiting_period_days: Optional[int] = Field(None, ge=0)
    copay_percentage: Optional[float] = Field(None, ge=0, le=100)
    room_rent_limit_percentage: Optional[float] = Field(None, ge=0, le=100)
    restoration_benefit: Optional[bool] = None
    no_claim_bonus: Optional[bool] = None
    customer_service_score: Optional[float] = Field(None, ge=0, le=5)
    premium_paying_term_years: Optional[int] = None
    policy_term_years: Optional[int] = None
    maturity_benefit: Optional[str] = None
    death_benefit: Optional[str] = None
    tax_benefit: Optional[str] = None
    policy_definition: Optional[str] = None
    target_audience: Optional[str] = None
    benefits: Optional[str] = None
    eligibility_criteria: Optional[str] = None
    description: Optional[str] = None
    exclusions: Optional[str] = None
    coverage_details: Optional[str] = None
    covered_conditions: Optional[str] = None
    riders: Optional[str] = None
    min_entry_age: Optional[int] = Field(None, ge=0, le=120)
    max_entry_age: Optional[int] = Field(None, ge=0, le=120)
    family_coverage: Optional[bool] = None

class PolicyResponse(PolicyBase):
    id: int
    company_id: Optional[int] = None
    claim_settlement_ratio: Optional[float] = None
    network_hospitals: Optional[int] = None
    waiting_period_days: Optional[int] = None
    copay_percentage: Optional[float] = None
    room_rent_limit_percentage: Optional[float] = None
    restoration_benefit: Optional[bool] = None
    no_claim_bonus: Optional[bool] = None
    customer_service_score: Optional[float] = None
    premium_paying_term_years: Optional[int] = None
    policy_term_years: Optional[int] = None
    maturity_benefit: Optional[str] = None
    death_benefit: Optional[str] = None
    tax_benefit: Optional[str] = None
    policy_definition: Optional[str] = None
    target_audience: Optional[str] = None
    benefits: Optional[str] = None
    eligibility_criteria: Optional[str] = None
    description: Optional[str] = None
    exclusions: Optional[str] = None
    coverage_details: Optional[str] = None
    covered_conditions: Optional[str] = None
    riders: Optional[str] = None
    min_entry_age: Optional[int] = None
    max_entry_age: Optional[int] = None
    family_coverage: Optional[bool] = None
    is_active: bool = True
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class PolicySearch(BaseModel):
    query: str
    top_k: int = Field(10, ge=1, le=50)
