from typing import Optional
from pydantic import BaseModel, Field


class PolicyRiskRequest(BaseModel):
    """User sends a policy ID and their profile to assess buying risk."""
    policy_id: int
    annual_income: Optional[float] = Field(None, ge=0)   # to check affordability
    monthly_expenses: Optional[float] = Field(None, ge=0)
    outstanding_loans: Optional[float] = Field(None, ge=0)
    age: Optional[int] = Field(None, ge=18, le=100)


class RiskFactor(BaseModel):
    """One individual risk factor with its severity."""
    factor: str        # e.g. "Low Claim Settlement Ratio"
    detail: str        # e.g. "CSR of 92.8% means ~7 in 100 claims are rejected"
    severity: str      # "Low", "Medium", "High"


class PolicyRiskResult(BaseModel):
    """Full risk assessment result for buying a specific policy."""
    policy_id: int
    policy_name: str
    provider: str
    overall_score: int          # 0 (safest) to 100 (riskiest)
    overall_label: str          # "Low Risk", "Medium Risk", "High Risk"
    risk_factors: list[RiskFactor]
    verdict: str                # plain-English buying advice
