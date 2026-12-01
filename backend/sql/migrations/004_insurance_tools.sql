CREATE TABLE IF NOT EXISTS dna_reports (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    metadata JSONB NOT NULL,
    UNIQUE (user_id, version)
);

CREATE TABLE IF NOT EXISTS recommendation_audits (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requested_at TIMESTAMP WITH TIME ZONE NOT NULL,
    customer_profile_snapshot JSONB NOT NULL,
    hlv_result JSONB NOT NULL,
    coverage_gap_result JSONB NOT NULL,
    inflation_assumptions JSONB NOT NULL,
    recommendation_scores JSONB NOT NULL,
    final_ranked_policies JSONB NOT NULL,
    confidence_score NUMERIC(6, 4),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fraud_checks (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    check_type VARCHAR(40) NOT NULL,
    risk_score NUMERIC(5, 2),
    risk_level VARCHAR(30),
    result JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS impact_simulations (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    simulation JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dna_reports_user_generated
    ON dna_reports(user_id, generated_at DESC);
CREATE INDEX IF NOT EXISTS idx_recommendation_audits_user_requested
    ON recommendation_audits(user_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_fraud_checks_user_created
    ON fraud_checks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_impact_simulations_user_created
    ON impact_simulations(user_id, created_at DESC);
