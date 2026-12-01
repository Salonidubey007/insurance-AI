# InsureAI Low-Level Design

## Services

### `InflationService`

Projects living, education, and medical costs using
`future = present * (1 + annual_rate) ** years`. Rates are configurable with
`LIVING_INFLATION_RATE`, `EDUCATION_INFLATION_RATE`, and
`MEDICAL_INFLATION_RATE`; defaults are 6%, 8%, and 10%.

### HLV calculation

The engine computes:

```text
Living Cost Corpus      = sum of each future year's projected living cost
Education Corpus        = children × projected regional education cost
Loan Liability Corpus   = reported outstanding loans
Emergency Corpus        = one year of current household expenses
Total Requirement       = sum of the four corpora
Net HLV                 = max(0, Total Requirement - Existing Life Cover)
Coverage Gap            = Total Requirement - Existing Life Cover
```

Annual living expenses are derived from monthly expenses and adjusted by the
configured location multiplier. Their projection is capped at 25 years.
Missing monthly expenses use the existing income-based estimate. Missing
education horizons use the configured default.

### `CoverageGapService`

Calculates signed coverage gap and a normalized gap-closure score. Life products
receive 0.1 when there is no positive gap; otherwise the score is policy
coverage divided by the positive remaining gap, capped at 1. Non-life products
mark this factor not applicable; it contributes no positive score.

### Financial, medical, provider, and confidence services

`FinancialResilienceService` calculates debt-to-income, expense, surplus, and
liquid-savings runway indicators. Component scores are respectively
`1 - min(debt_to_income / 0.5, 1)`, `1 - expense_ratio`,
`min(surplus_ratio / 0.4, 1)`, and `min(savings_months / 6, 1)`. It uses
component weights 30/25/25/20%, renormalizing over supplied data, and reports
its data-availability score. Missing liquid savings are not inferred from
investments.

`MedicalSeverityService` maps reported conditions to Moderate (0.70), High
(0.85), or Critical (1.00); no listed condition is 0.50. This is a screening
signal only, not a medical diagnosis or underwriting decision.

`ProviderQualityService` normalizes claim settlement ratio, network hospitals,
waiting period, room-rent/co-pay terms, restoration, no-claim bonus, and service
rating. It renormalizes across known inputs, returns a breakdown, and reports
the fraction of provider-quality weight supported by supplied data. Co-pay is
combined with room-rent limits for the room-rent component. Unknown values stay
null. Normalization uses CSR/100, network hospitals capped at 5,000, waiting
period decreasing linearly to zero at 365 days, room-rent percentage/100,
one-or-zero for stated benefits, and service rating/5.

`DependencyScoreService` assigns 0.20, 0.40, 0.60, 0.80, and 1.00 for zero,
one, two, three, and four-or-more dependents.

`ConfidenceScoreService` combines goal-classification confidence (25%), profile
completeness (25%), financial/coverage/medical data completeness (30%), and
provider-data availability (20%). Labels are High at 85%+, Medium at 65–84%,
and Low below 65%. Confidence is independent of the weighted recommendation
score.

### `GoalClassificationService`

Returns `{category, subcategory, confidence}` using ordered phrase rules. The
recommendation engine filters active candidates by category before scoring and
narrows to an exact catalog subcategory when one exists.

## Scoring

| Factor | Weight |
|---|---:|
| Goal alignment | 20% |
| Profile suitability | 15% |
| HLV adequacy | 15% |
| Coverage gap closure | 10% |
| Affordability | 10% |
| Financial resilience | 5% |
| Medical severity | 5% |
| Family dependency | 5% |
| Provider quality | 10% |
| Product safety | 5% |

`final_score = content_score = sum(normalized_factor × factor_weight)`.
HLV adequacy uses thresholds 1.00, 0.80, 0.50, and 0.10 at ratios 1.00, 0.75,
0.50, and below 0.50 respectively. Non-life products have HLV adequacy 1.00. Affordability
uses premium-to-budget bands: 20% or less = 1.00, 40% = 0.90, 60% = 0.75,
80% = 0.60, 100% = 0.40, and over budget = 0.10.

## API changes

| Method and path | Purpose |
|---|---|
| `POST /api/recommendations` | Return ranked products, explanations, score components, HLV breakdown, coverage gap, and assumptions. |
| `GET /api/recommendations/assumptions` | Return the active inflation rates. |
| `POST /api/recommendations/classify-goal` | Classify a goal before profile submission. |
| `POST /api/users/profile` | Save individual or business profile fields. |
| `POST /api/compare` | Compare two to four unique, active policies in one category; returns full available policy attributes. |

## Business profile

Optional fields include industry, annual turnover, employee count, business
assets, fleet size, and business location. They are stored in the user record
and contribute to profile suitability and business-category candidate selection.
Liquid savings are captured separately from investments for resilience estimates.

## Localization and UI

The frontend uses JSON-backed English and Hindi dictionaries with persisted
language selection, a profile-first assessment action, educational insurance
category cards, protection reasons, an illustrated recommendation journey, and
a side-by-side policy comparison. The recommendation view displays active
inflation assumptions and projected education cost instead of unsupported
charts. Checkout is informational only: no payment is processed and no policy
is activated by this application.
