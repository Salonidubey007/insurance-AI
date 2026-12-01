ALTER TABLE users ADD COLUMN IF NOT EXISTS bmi NUMERIC(4, 1);
ALTER TABLE users ADD COLUMN IF NOT EXISTS smoker BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS alcohol_use BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS family_history BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS diabetes BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS hypertension BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS asthma BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS heart_disease BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cancer_history BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS kidney_disease BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS stroke_history BOOLEAN;

ALTER TABLE policies ADD COLUMN IF NOT EXISTS exclusions TEXT;
ALTER TABLE policies ADD COLUMN IF NOT EXISTS coverage_details TEXT;
ALTER TABLE policies ADD COLUMN IF NOT EXISTS covered_conditions TEXT;
ALTER TABLE policies ADD COLUMN IF NOT EXISTS riders TEXT;
ALTER TABLE policies ADD COLUMN IF NOT EXISTS min_entry_age INTEGER;
ALTER TABLE policies ADD COLUMN IF NOT EXISTS max_entry_age INTEGER;
ALTER TABLE policies ADD COLUMN IF NOT EXISTS family_coverage BOOLEAN;

CREATE TABLE IF NOT EXISTS companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255),
    website TEXT,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL;
ALTER TABLE policies ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL;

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
