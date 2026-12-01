// Global TypeScript types for InsureAI

export type Language = 'en' | 'hi';

export interface User {
  id: number;
  email: string;
  full_name?: string;
  age?: number;
  gender?: string;
  marital_status?: string;
  country?: string;
  state?: string;
  location_tier?: 'Metro' | 'Urban' | 'Semi Urban' | 'Rural';
  dependents?: number;
  spouse_count?: number;
  children_count?: number;
  parent_dependents?: number;
  occupation?: string;
  annual_income?: number;
  monthly_expenses?: number;
  monthly_emi?: number;
  outstanding_loans?: number;
  savings?: number;
  existing_investments?: number;
  existing_life_cover?: number;
  existing_health_cover?: number;
  existing_motor_cover?: string;
  existing_corporate_benefits?: string;
  industry_type?: string;
  annual_turnover?: number;
  employee_count?: number;
  business_assets?: number;
  fleet_size?: number;
  business_location?: string;
  education_years?: number;
  city?: string;
  risk_appetite?: string;
  insurance_goals?: string;
  medical_conditions?: string;
  bmi?: number;
  smoker?: boolean | null;
  alcohol_use?: boolean | null;
  family_history?: boolean | null;
  diabetes?: boolean | null;
  hypertension?: boolean | null;
  asthma?: boolean | null;
  heart_disease?: boolean | null;
  cancer_history?: boolean | null;
  kidney_disease?: boolean | null;
  stroke_history?: boolean | null;
  existing_policies?: string;
  user_type?: 'Customer' | 'Individual Customer' | 'Family Customer' | 'Corporate Customer' | 'SME Customer' | 'Insurance Company Admin' | 'Super Admin';
  role: string;
  company_id?: number;
  is_active: boolean;
  created_at: string;
}

export interface Policy {
  id: number;
  policy_name: string;
  provider: string;
  category: string;
  subcategory?: string;
  premium: number;
  coverage: number;
  claim_settlement_ratio?: number | null;
  network_hospitals?: number | null;
  waiting_period_days?: number | null;
  copay_percentage?: number | null;
  room_rent_limit_percentage?: number | null;
  restoration_benefit?: boolean | null;
  no_claim_bonus?: boolean | null;
  customer_service_score?: number | null;
  premium_paying_term_years?: number;
  policy_term_years?: number;
  maturity_benefit?: string;
  death_benefit?: string;
  tax_benefit?: string;
  policy_definition?: string;
  target_audience?: string;
  benefits?: string;
  eligibility_criteria?: string;
  description?: string;
  exclusions?: string;
  coverage_details?: string;
  covered_conditions?: string;
  riders?: string;
  min_entry_age?: number | null;
  max_entry_age?: number | null;
  family_coverage?: boolean | null;
  is_active: boolean;
  created_at: string;
}

export interface RecommendationScore {
  policy_id: number;
  policy_name: string;
  provider: string;
  category: string;
  subcategory?: string;
  premium: number;
  coverage: number;
  claim_settlement_ratio?: number | null;
  network_hospitals?: number | null;
  waiting_period_days?: number | null;
  copay_percentage?: number | null;
  room_rent_limit_percentage?: number | null;
  restoration_benefit?: boolean | null;
  no_claim_bonus?: boolean | null;
  customer_service_score?: number | null;
  premium_paying_term_years?: number;
  policy_term_years?: number;
  maturity_benefit?: string;
  death_benefit?: string;
  tax_benefit?: string;
  policy_definition?: string;
  target_audience?: string;
  benefits?: string;
  eligibility_criteria?: string;
  description?: string;
  exclusions?: string;
  coverage_details?: string;
  covered_conditions?: string;
  riders?: string;
  min_entry_age?: number | null;
  max_entry_age?: number | null;
  family_coverage?: boolean | null;
  affordability_score?: number;
  affordability_band?: string;
  hlv_target?: number;
  required_hlv?: number;
  coverage_gap?: number;
  coverage_gap_closed_percentage?: number | null;
  disposable_surplus?: number;
  insurance_budget?: number;
  content_score: number;
  final_score: number;
  overall_score: number;
  score_breakdown?: Record<string, number | null>;
  suitability_score?: number | null;
  suitability_breakdown?: Record<string, number | null>;
  risk_safety_score?: number | null;
  coverage_quality_score?: number | null;
  claim_settlement_score?: number | null;
  hlv_adequacy_score?: number | null;
  coverage_gap_score?: number | null;
  financial_resilience_score?: number | null;
  financial_resilience_breakdown: Record<string, unknown>;
  goal_alignment_score: number;
  profile_suitability_score: number;
  medical_risk_score: number;
  medical_alignment_score?: number | null;
  medical_severity_score: number;
  severity_label: string;
  medical_explanation: string;
  medical_explanation_hindi: string;
  dependency_score: number;
  total_dependents: number;
  provider_quality_score?: number | null;
  provider_quality_breakdown: Record<string, number | null>;
  insurer_reliability_score?: number | null;
  product_safety_score: number;
  confidence_score: number;
  confidence_label: string;
  confidence_breakdown: Record<string, number>;
  explanation_factors: Record<string, number | null>;
  policy_risk_score: number;
  policy_risk_label: string;
  explanation: string;
  explanation_hindi?: string;
}

export interface CartItem {
  policy: Policy;
  added_at: string;
}

export interface Company {
  id: number;
  name: string;
  email?: string;
  website?: string;
  description?: string;
  is_active: boolean;
  created_at: string;
}

export type ThemeMode = 'light' | 'dark' | 'ocean' | 'saffron';

export interface RecommendationResponse {
  user_id: number;
  hlv?: number;
  disposable_surplus?: number;
  insurance_budget?: number;
  existing_life_gap?: number;
  existing_health_gap?: number;
  required_hlv?: number;
  coverage_gap?: number;
  hlv_breakdown: Record<string, number>;
  inflation_assumptions: Record<string, number>;
  goal_classification: {
    category?: string | null;
    subcategory?: string | null;
    confidence: number;
  };
  scoring_weights: Record<string, number>;
  confidence_formula: Record<string, number>;
  profile_risk: ProfileRiskResult;
  recommendations: RecommendationScore[];
  generated_at: string;
}

export interface ProfileRiskResult {
  score: number | null;
  level: string;
  top_risks: Array<{ factor: string; score: number }>;
  factor_scores: Record<string, number | null>;
  data_completeness: number;
}

export interface Token {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface InsuranceHealthResult {
  life_protection_score: number | null;
  health_protection_score: number | null;
  retirement_score: number | null;
  emergency_fund_score: number | null;
  overall_score: number | null;
  overall_label: string;
  available_component_count: number;
  component_count: number;
  required_hlv: number;
  coverage_gaps: { life: number; health: number };
}

export interface FraudCheckResult {
  risk_score: number;
  risk_level: 'Low' | 'Medium' | 'High';
  detected_indicators: string[];
  safety_recommendations: string[];
  assessment_scope: string;
  ai_investigation?: string;
  has_llm_analysis?: boolean;
}

export interface PolicyAuthenticityResult {
  authenticity_score: number;
  status: 'Verified' | 'Needs Review' | 'Potential Fraud';
  checks: Array<{ code: string; passed: boolean }>;
  coverage_premium_ratio: number | null;
  verification_scope: string;
}

export interface FamilyImpactScenario {
  total_coverage: number;
  coverage_gap: number;
  protection_deficit: number;
  future_education_funding: {
    need: number;
    shortfall_if_fully_allocated: number;
  };
  loan_protection: {
    need: number;
    shortfall_if_fully_allocated: number;
  };
  estimated_family_security: number | null;
}

export interface FamilyImpactResult {
  required_hlv: number | null;
  scenario_a: FamilyImpactScenario;
  scenario_b: FamilyImpactScenario;
  scenario_b_source: string;
  allocation_note: string;
  inflation_assumptions: Record<string, number>;
}

export interface LoginOtpChallenge {
  otp_required: true;
  message: string;
}

export type LoginResponse = Token | LoginOtpChallenge;

export interface FeedbackItem {
  id: number;
  user_id: number;
  policy_id: number;
  feedback_type: 'like' | 'dislike' | 'purchase';
  comment?: string;
  created_at: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  recommended_policies?: RecommendationScore[];
}
