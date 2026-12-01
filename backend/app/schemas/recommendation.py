from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

class RecommendationRequest(BaseModel):
    user_id: Optional[int] = None
    top_k: int = Field(10, ge=1, le=50)


class LifeEstimateRequest(BaseModel):
    age: int = Field(30, ge=18, le=100)
    annual_income: float = Field(0, ge=0)
    monthly_expenses: float = Field(0, ge=0)
    monthly_emi: float = Field(0, ge=0)
    outstanding_loans: float = Field(0, ge=0)
    spouse_count: int = Field(0, ge=0, le=1)
    children_count: int = Field(0, ge=0, le=10)
    parent_dependents: int = Field(0, ge=0, le=10)
    existing_life_cover: float = Field(0, ge=0)
    location_tier: str = Field("Urban", pattern="^(Metro|Urban|Semi Urban|Rural)$")
    education_years: int = Field(15, ge=0, le=50)

class RecommendationScore(BaseModel):
    policy_id: int
    policy_name: str
    provider: str
    category: str
    subcategory: Optional[str] = None
    premium: float
    coverage: float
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
    affordability_band: Optional[str] = None
    hlv_target: Optional[float] = None
    required_hlv: Optional[float] = None
    coverage_gap: Optional[float] = None
    coverage_gap_closed_percentage: Optional[float] = None
    disposable_surplus: Optional[float] = None
    insurance_budget: Optional[float] = None
    content_score: float
    final_score: float
    overall_score: float
    score_breakdown: Dict[str, Optional[float]] = Field(default_factory=dict)
    suitability_score: Optional[float] = None
    suitability_breakdown: Dict[str, Optional[float]] = Field(default_factory=dict)
    risk_safety_score: Optional[float] = None
    coverage_quality_score: Optional[float] = None
    claim_settlement_score: Optional[float] = None
    hlv_adequacy_score: Optional[float] = None
    coverage_gap_score: Optional[float] = None
    financial_resilience_score: Optional[float] = None
    financial_resilience_breakdown: Dict[str, Any] = Field(default_factory=dict)
    goal_alignment_score: float
    profile_suitability_score: float
    medical_risk_score: float
    medical_alignment_score: Optional[float] = None
    medical_severity_score: float
    severity_label: str
    medical_explanation: str
    medical_explanation_hindi: str
    dependency_score: float
    total_dependents: int
    provider_quality_score: Optional[float] = None
    provider_quality_breakdown: Dict[str, Optional[float]] = Field(default_factory=dict)
    insurer_reliability_score: Optional[float] = None
    product_safety_score: float
    confidence_score: float
    confidence_label: str
    confidence_breakdown: Dict[str, float] = Field(default_factory=dict)
    recommendation_confidence: Optional[float] = None
    recommendation_confidence_label: Optional[str] = None
    recommendation_confidence_components: Dict[str, float] = Field(default_factory=dict)
    explanation_factors: dict[str, Optional[float]] = Field(default_factory=dict)
    policy_risk_score: float        # normalized 0.0 (safest) to 1.0 (riskiest)
    policy_risk_label: str          # "Low Risk", "Medium Risk", "High Risk"
    explanation: str
    explanation_hindi: Optional[str] = None

class RecommendationResponse(BaseModel):
    user_id: int
    hlv: Optional[float] = None
    disposable_surplus: Optional[float] = None
    insurance_budget: Optional[float] = None
    existing_life_gap: Optional[float] = None
    existing_health_gap: Optional[float] = None
    required_hlv: Optional[float] = None
    coverage_gap: Optional[float] = None
    hlv_breakdown: dict[str, float] = Field(default_factory=dict)
    inflation_assumptions: dict[str, float] = Field(default_factory=dict)
    goal_classification: dict[str, object] = Field(default_factory=dict)
    scoring_weights: dict[str, float] = Field(default_factory=dict)
    confidence_formula: dict[str, float] = Field(default_factory=dict)
    recommendation_confidence_formula: dict[str, float] = Field(default_factory=dict)
    profile_risk: dict[str, Any] = Field(default_factory=dict)
    why_recommended: List[dict[str, Any]] = Field(default_factory=list)
    factors_used: List[str] = Field(default_factory=list)
    assumptions_used: dict[str, float] = Field(default_factory=dict)
    last_updated: Optional[datetime] = None
    confidence_score: Optional[float] = None
    recommendations: List[RecommendationScore]
    generated_at: datetime
