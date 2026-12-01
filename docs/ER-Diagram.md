# InsureAI Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ FEEDBACK : submits
    POLICIES ||--o{ FEEDBACK : receives
    USERS ||--o{ RECOMMENDATIONS : receives
    POLICIES ||--o{ RECOMMENDATIONS : appears_in
    USERS ||--o{ PURCHASES : makes
    POLICIES ||--o{ PURCHASES : purchased_as
    USERS ||--o{ RATINGS : submits
    POLICIES ||--o{ RATINGS : receives
    COMPANIES ||--o{ POLICIES : offers

    USERS {
        int id PK
        string email UK
        string full_name
        int age
        string user_type
        decimal annual_income
        decimal monthly_expenses
        decimal monthly_emi
        decimal outstanding_loans
        decimal savings
        decimal existing_life_cover
        string industry_type
        decimal annual_turnover
        int employee_count
        decimal business_assets
        int fleet_size
        string business_location
    }
    POLICIES {
        int id PK
        int company_id FK
        string category
        string subcategory
        decimal premium
        decimal coverage
        decimal claim_settlement_ratio
        int network_hospitals
        int waiting_period_days
        decimal copay_percentage
        decimal room_rent_limit_percentage
        boolean restoration_benefit
        boolean no_claim_bonus
        decimal customer_service_score
        boolean is_active
    }
    RECOMMENDATIONS {
        int id PK
        int user_id FK
        int policy_id FK
        decimal content_score
        decimal final_score
        decimal goal_alignment_score
        decimal profile_suitability_score
        decimal hlv_adequacy_score
        decimal coverage_gap_score
        decimal affordability_score
        decimal medical_risk_score
        decimal financial_resilience_score
        decimal medical_severity_score
        decimal dependency_score
        decimal provider_quality_score
        decimal product_safety_score
        decimal confidence_score
        string confidence_label
    }
    FEEDBACK {
        int id PK
        int user_id FK
        int policy_id FK
        string feedback_type
        string comment
    }
    PURCHASES {
        int id PK
        int user_id FK
        int policy_id FK
        decimal premium_paid
        string status
    }
    RATINGS {
        int id PK
        int user_id FK
        int policy_id FK
        decimal rating
    }
    COMPANIES {
        int id PK
        string name
        string email
    }
```

Inflation assumptions are application configuration rather than user records.
Recommendations persist normalized factor scores, the final content score,
confidence, and explanation data; no collaborative score is stored or emitted.
