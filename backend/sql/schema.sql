-- Legacy relational schema reference. Runtime tables are created from
-- backend/app/db/models.py by SQLAlchemy; this script is not executed at startup.

CREATE TABLE IF NOT EXISTS companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255),
    website TEXT,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    age INTEGER,
    gender VARCHAR(20),
    marital_status VARCHAR(20),
    location_tier VARCHAR(30) DEFAULT 'Urban',
    dependents INTEGER DEFAULT 0,
    spouse_count INTEGER DEFAULT 0,
    children_count INTEGER DEFAULT 0,
    parent_dependents INTEGER DEFAULT 0,
    occupation VARCHAR(100),
    annual_income NUMERIC(15, 2),
    monthly_expenses NUMERIC(15, 2),
    monthly_emi NUMERIC(15, 2),
    outstanding_loans NUMERIC(15, 2),
    savings NUMERIC(15, 2),
    existing_investments NUMERIC(15, 2),
    existing_life_cover NUMERIC(15, 2),
    existing_health_cover NUMERIC(15, 2),
    existing_motor_cover TEXT,
    existing_corporate_benefits TEXT,
    user_type VARCHAR(50) DEFAULT 'Customer',
    industry_type VARCHAR(100),
    annual_turnover NUMERIC(15, 2),
    employee_count INTEGER,
    business_assets NUMERIC(15, 2),
    fleet_size INTEGER,
    business_location VARCHAR(255),
    education_years INTEGER,
    city VARCHAR(100),
    existing_policies TEXT,
    medical_conditions TEXT,
    bmi NUMERIC(4, 1),
    smoker BOOLEAN,
    alcohol_use BOOLEAN,
    family_history BOOLEAN,
    diabetes BOOLEAN,
    hypertension BOOLEAN,
    asthma BOOLEAN,
    heart_disease BOOLEAN,
    cancer_history BOOLEAN,
    kidney_disease BOOLEAN,
    stroke_history BOOLEAN,
    risk_appetite VARCHAR(20) DEFAULT 'Medium',
    insurance_goals TEXT,
    role VARCHAR(20) DEFAULT 'user',
    company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policies (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
    policy_name VARCHAR(255) NOT NULL,
    provider VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    subcategory VARCHAR(100),
    premium NUMERIC(12, 2) NOT NULL,
    coverage NUMERIC(15, 2) NOT NULL,
    claim_settlement_ratio NUMERIC(5, 2),
    network_hospitals INTEGER,
    waiting_period_days INTEGER,
    copay_percentage NUMERIC(5, 2),
    room_rent_limit_percentage NUMERIC(5, 2),
    restoration_benefit BOOLEAN,
    no_claim_bonus BOOLEAN,
    customer_service_score NUMERIC(3, 2),
    premium_paying_term_years INTEGER,
    policy_term_years INTEGER,
    maturity_benefit TEXT,
    death_benefit TEXT,
    tax_benefit TEXT,
    policy_definition TEXT,
    target_audience TEXT,
    benefits TEXT,
    eligibility_criteria TEXT,
    description TEXT,
    exclusions TEXT,
    coverage_details TEXT,
    covered_conditions TEXT,
    riders TEXT,
    min_entry_age INTEGER,
    max_entry_age INTEGER,
    family_coverage BOOLEAN,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ratings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    policy_id INTEGER NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    rating NUMERIC(3, 2) NOT NULL CHECK (rating >= 1 AND rating <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, policy_id)
);

CREATE TABLE IF NOT EXISTS purchases (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    policy_id INTEGER NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    premium_paid NUMERIC(12, 2),
    purchase_date DATE DEFAULT CURRENT_DATE,
    expiry_date DATE,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feedback (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    policy_id INTEGER NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    feedback_type VARCHAR(20) NOT NULL CHECK (feedback_type IN ('like', 'dislike', 'purchase')),
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recommendations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    policy_id INTEGER NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    content_score NUMERIC(5, 4),
    final_score NUMERIC(5, 4),
    goal_alignment_score NUMERIC(5, 4),
    profile_suitability_score NUMERIC(5, 4),
    hlv_adequacy_score NUMERIC(5, 4),
    coverage_gap_score NUMERIC(5, 4),
    coverage_gap_closed_percentage NUMERIC(5, 4),
    affordability_score NUMERIC(5, 4),
    affordability_band VARCHAR(40),
    medical_risk_score NUMERIC(5, 4),
    insurer_reliability_score NUMERIC(5, 4),
    product_safety_score NUMERIC(5, 4),
    financial_resilience_score NUMERIC(5, 4),
    medical_severity_score NUMERIC(5, 4),
    severity_label VARCHAR(30),
    dependency_score NUMERIC(5, 4),
    total_dependents INTEGER,
    provider_quality_score NUMERIC(5, 4),
    confidence_score NUMERIC(5, 4),
    confidence_label VARCHAR(30),
    explanation_factors JSONB,
    financial_resilience_breakdown JSONB,
    provider_quality_breakdown JSONB,
    confidence_breakdown JSONB,
    explanation TEXT,
    was_clicked BOOLEAN DEFAULT FALSE,
    was_purchased BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_policies_category ON policies(category);
CREATE INDEX idx_ratings_user ON ratings(user_id);
CREATE INDEX idx_ratings_policy ON ratings(policy_id);
CREATE INDEX idx_purchases_user ON purchases(user_id);
CREATE INDEX idx_purchases_policy ON purchases(policy_id);
CREATE INDEX idx_feedback_user ON feedback(user_id);
CREATE INDEX idx_feedback_policy ON feedback(policy_id);
CREATE INDEX idx_recommendations_user ON recommendations(user_id);
CREATE INDEX idx_recommendations_policy ON recommendations(policy_id);
CREATE INDEX idx_recommendations_score ON recommendations(final_score DESC);

CREATE TABLE IF NOT EXISTS risk_assessments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    score NUMERIC(5, 2),
    level VARCHAR(30) NOT NULL,
    top_risks JSONB NOT NULL DEFAULT '[]'::jsonb,
    factor_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
    data_completeness NUMERIC(4, 3) NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policy_features (
    id SERIAL PRIMARY KEY,
    policy_id INTEGER NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    feature_key VARCHAR(100) NOT NULL,
    feature_value TEXT NOT NULL,
    UNIQUE(policy_id, feature_key)
);

CREATE TABLE IF NOT EXISTS policy_benefits (
    id SERIAL PRIMARY KEY,
    policy_id INTEGER NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    benefit TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS policy_exclusions (
    id SERIAL PRIMARY KEY,
    policy_id INTEGER NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    exclusion TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comparisons (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    policy_ids JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS translations (
    locale VARCHAR(5) NOT NULL,
    translation_key VARCHAR(255) NOT NULL,
    translation_value TEXT NOT NULL,
    PRIMARY KEY (locale, translation_key)
);

CREATE TABLE IF NOT EXISTS insurer_submissions (
    id SERIAL PRIMARY KEY,
    submitted_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
    policy_data JSONB NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    review_notes TEXT,
    reviewed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    policy_id INTEGER REFERENCES policies(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
