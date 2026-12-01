from typing import Optional
from pydantic import BaseModel, Field, field_validator


class CompareRequest(BaseModel):
    """User sends 2 to 4 policy IDs to compare."""
    policy_ids: list[int] = Field(..., min_length=2, max_length=4)

    @field_validator("policy_ids")
    @classmethod
    def policy_ids_must_be_unique(cls, policy_ids: list[int]) -> list[int]:
        if len(set(policy_ids)) != len(policy_ids):
            raise ValueError("Policy IDs must be unique")
        return policy_ids


class PolicyCompareItem(BaseModel):
    """One policy's data in the comparison table."""
    id: int
    policy_name: str
    provider: str
    category: str
    premium: float                          # annual premium in ₹
    coverage: float                         # sum assured in ₹
    subcategory: Optional[str] = None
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
    affordability_score: Optional[float] = None
    risk_match_score: Optional[float] = None
    benefit_count: Optional[int] = None

    # ── Derived verdict fields ────────────────────────────────────────────────
    cheapest_premium: bool = False          # True if this has the lowest premium
    highest_coverage: bool = False          # True if this has the highest coverage
    best_csr: bool = False                  # True if this has the best CSR


class CompareResponse(BaseModel):
    """Full comparison result returned to the frontend."""
    policies: list[PolicyCompareItem]
    summary: str                            # one plain-English summary line
