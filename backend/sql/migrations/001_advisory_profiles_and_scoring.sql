ALTER TABLE users ADD COLUMN IF NOT EXISTS industry_type VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS annual_turnover NUMERIC(15, 2);
ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_count INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS business_assets NUMERIC(15, 2);
ALTER TABLE users ADD COLUMN IF NOT EXISTS fleet_size INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS business_location VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS education_years INTEGER;

ALTER TABLE recommendations DROP COLUMN IF EXISTS collaborative_score;
ALTER TABLE recommendations DROP COLUMN IF EXISTS hybrid_score;
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS final_score NUMERIC(5, 4);
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS goal_alignment_score NUMERIC(5, 4);
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS profile_suitability_score NUMERIC(5, 4);
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS hlv_adequacy_score NUMERIC(5, 4);
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS coverage_gap_score NUMERIC(5, 4);
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS affordability_score NUMERIC(5, 4);
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS medical_risk_score NUMERIC(5, 4);
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS insurer_reliability_score NUMERIC(5, 4);
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS product_safety_score NUMERIC(5, 4);

CREATE INDEX IF NOT EXISTS idx_recommendations_score ON recommendations(final_score DESC);
