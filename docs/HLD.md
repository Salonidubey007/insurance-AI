# InsureAI High-Level Design

## Purpose

InsureAI is a standalone insurance advisory platform. It evaluates a person's or
business's stated protection goals against the available policy catalog, profile,
estimated needs, affordability, and product information. It presents ranked
recommendations with the assumptions and factors used.

## Logical architecture

```mermaid
flowchart LR
    Browser[React advisory UI] -->|HTTPS JSON| API[FastAPI application]
    API --> Auth[Authentication and profile API]
    API --> Classify[Goal classification service]
    API --> Recommend[Recommendation engine]
    Recommend --> HLV[Inflation and HLV calculations]
    Recommend --> Gap[Coverage gap service]
    Recommend --> Resilience[Financial resilience service]
    Recommend --> Medical[Medical severity service]
    Recommend --> Quality[Provider quality service]
    Recommend --> Confidence[Recommendation confidence service]
    Recommend --> Risk[Policy risk assessment]
    API --> Persistence[(Profile and policy store)]
    Recommend --> Catalog[(Active policy catalog)]
    Browser --> Locale[English and Hindi resources]
```

The current local deployment persists profiles and catalog data in CSV files.
The SQL schema and migration provide the relational database shape for a
database-backed deployment. Financial assumptions are configurable through
application settings and environment variables.

## Recommendation lifecycle

1. Read the authenticated profile and requested insurance goal.
2. Classify the goal into a category, subcategory, and confidence.
3. Filter active products by category and, where available in the catalog, by
   the classified subcategory.
4. Calculate projected HLV, existing life coverage gap, annual affordability,
   financial resilience, medical severity, provider quality, and confidence.
5. Normalize ten advisory factors to `[0, 1]`, apply the fixed
   weights, and sort by final score with premium as a tie-breaker.
6. Return score components, available policy data, confidence, inflation
   assumptions, and a bilingual explanation. Unknown catalog values remain
   null and are not represented as measured zeroes.

The fixed score weights are: goal 20%, profile 15%, HLV adequacy 15%, gap
closure 10%, affordability 15%, financial resilience 5%, medical severity 10%,
dependency 5%, provider quality 10%, and product safety 5%. The score is a
weighted content assessment; confidence is reported separately and does not
change the score.

The final score is the content score. No collaborative model or collaborative
score is used.

## Security and privacy

Profile and recommendation operations require an authenticated user. Business
profile fields are optional and are only used to assess business protection
needs. User-provided medical and financial information should be handled as
sensitive data in production deployments.

## Availability and extensibility

Calculation services are stateless and independently testable. Provider-quality
inputs are sourced from the policy catalog; unavailable fields reduce
provider-data availability and recommendation confidence. The catalog store and
database schema can evolve without changing the scoring contract.
Inflation rates, retirement age, education horizon, regional multipliers, and
regional education-cost baselines are application settings.
