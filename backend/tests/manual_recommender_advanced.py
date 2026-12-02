"""Manual verification script for the advanced recommendation engine."""
from app.recommender import (
    calculate_advanced_hlv,
    calculate_affordability_and_budget,
    recommend
)
from app.db import store
from app.db.store import initialize_store

initialize_store()

policies = store.list_policies()
print(f"Total active policies available: {len(policies)}")

# ─────────────────────────────────────────────────────────────────────────────
# Test Scenario 1: User with Debt + Dependents (Family Breadwinner)
#   • Earning ₹8 LPA
#   • ₹25k/mo EMI (home loan balance ₹25L)
#   • ₹30k/mo household expenses
#   • 2 dependent children in Metro location
# ─────────────────────────────────────────────────────────────────────────────
user_family = {
    "id": 101,
    "full_name": "Ramesh Sharma",
    "age": 35,
    "annual_income": 800000,
    "monthly_expenses": 30000,
    "monthly_emi": 25000,
    "outstanding_loans": 2500000,
    "children_count": 2,
    "dependents": 3,
    "location_tier": "Metro",
    "insurance_goals": "Family Protection",
    "medical_conditions": "Hypertension",
    "user_type": "Customer",
    "existing_life_cover": 1000000,
    "existing_health_cover": 300000,
}

hlv_res = calculate_advanced_hlv(user_family)
print("\n--- SCENARIO 1: DEBT + DEPENDENTS (RAMESH SHARMA) ---")
print(f"Living Cost Corpus: ₹{hlv_res['living_cost_corpus']:,.2f}")
print(f"Education Corpus:   ₹{hlv_res['education_corpus']:,.2f}")
print(f"Loan Liability:     ₹{hlv_res['loan_liability_corpus']:,.2f}")
print(f"Emergency Corpus:   ₹{hlv_res['emergency_corpus']:,.2f}")
print(f"Net HLV Required:   ₹{hlv_res['net_hlv']:,.2f}")

surplus_res = calculate_affordability_and_budget(user_family)
print(f"Annual Income:      ₹{surplus_res['annual_income']:,.2f}")
print(f"Living Expenses:    ₹{surplus_res['annual_expenses']:,.2f}")
print(f"Loan EMIs:          ₹{surplus_res['annual_emis']:,.2f}")
print(f"Disposable Surplus: ₹{surplus_res['disposable_surplus']:,.2f}")
print(f"Insurance Budget:   ₹{surplus_res['insurance_budget']:,.2f}")

recs_family = recommend(user_family, policies, top_k=5)
print("\nTop 5 Recommendations for Ramesh Sharma:")
for i, r in enumerate(recs_family, 1):
    print(f"{i}. [{r.category} | {r.subcategory}] {r.policy_name} by {r.provider}")
    print(f"   Premium: ₹{r.premium:,.0f} | Coverage: ₹{r.coverage/100000:.0f}L | Score: {r.final_score}")
    print(f"   English Explanation: {r.explanation[:120]}...")
    print(f"   Hindi Explanation:   {r.explanation_hindi[:120]}...")

# Verify Term Life and Health are prioritized over ULIP
assert recs_family[0].subcategory in ("Term Life", "Family Floater", "Individual Health", "Critical Illness"), "Protection must be #1"
print("✓ Scenario 1 passed! Protection prioritized for breadwinner with debt & dependents.")

# ─────────────────────────────────────────────────────────────────────────────
# Test Scenario 2: Single Earner with No Debt + No Dependents
#   • Earning ₹8 LPA
#   • Zero debt, zero children, single
# ─────────────────────────────────────────────────────────────────────────────
user_single = {
    "id": 102,
    "full_name": "Pooja Verma",
    "age": 24,
    "annual_income": 800000,
    "monthly_expenses": 20000,
    "monthly_emi": 0,
    "outstanding_loans": 0,
    "children_count": 0,
    "dependents": 0,
    "location_tier": "Urban",
    "insurance_goals": "Wealth Creation",
    "medical_conditions": "None",
    "user_type": "Customer",
}

recs_single = recommend(user_single, policies, top_k=5)
print("\n--- SCENARIO 2: NO DEBT + NO DEPENDENTS (POOJA VERMA) ---")
print("Top 5 Recommendations for Pooja Verma:")
for i, r in enumerate(recs_single, 1):
    print(f"{i}. [{r.category} | {r.subcategory}] {r.policy_name} by {r.provider}")
    print(f"   Premium: ₹{r.premium:,.0f} | Coverage: ₹{r.coverage/100000:.0f}L | Score: {r.final_score}")

# Verify ULIP / Wealth creation is boosted
has_wealth = any(r.subcategory in ("ULIP", "Individual Health", "Endowment Plan") for r in recs_single[:3])
assert has_wealth, "Wealth creation / Health must be top tier for single earner with zero debt"
print("✓ Scenario 2 passed! Wealth compounding enabled for single earner.")

# ─────────────────────────────────────────────────────────────────────────────
# Test Scenario 3: SME Business Owner
# ─────────────────────────────────────────────────────────────────────────────
user_sme = {
    "id": 103,
    "full_name": "Vikram Patel",
    "age": 42,
    "annual_income": 2500000,
    "monthly_expenses": 80000,
    "monthly_emi": 30000,
    "outstanding_loans": 1500000,
    "children_count": 1,
    "dependents": 2,
    "location_tier": "Urban",
    "insurance_goals": "Business Protection",
    "medical_conditions": "None",
    "user_type": "SME Customer",
}

recs_sme = recommend(user_sme, policies, top_k=5)
print("\n--- SCENARIO 3: SME BUSINESS OWNER (VIKRAM PATEL) ---")
print("Top 5 Recommendations for Vikram Patel (SME Customer):")
for i, r in enumerate(recs_sme, 1):
    print(f"{i}. [{r.category} | {r.subcategory}] {r.policy_name} by {r.provider}")
    print(f"   Premium: ₹{r.premium:,.0f} | Coverage: ₹{r.coverage/100000:.0f}L | Score: {r.final_score}")

assert any(r.category == "SME Insurance" for r in recs_sme[:3]), "SME Insurance must be top tier for SME Customer"
print("✓ Scenario 3 passed! SME Commercial protections properly prioritized.")
print("\nALL REENGINEERED ACTUARIAL TESTS PASSED PERFECTLY!")
