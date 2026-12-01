"""Advanced Insurance Safety, Fraud Detection & Mis-Selling Prevention Services."""

import re
from typing import Any


class PolicySafetyScanner:
    """Scans policy documents, brochures, or text for sub-limits, exclusions, and co-pays."""

    @classmethod
    def scan(cls, document_text: str) -> dict[str, Any]:
        text = document_text.strip()
        lower = text.casefold()

        # 1. Room rent limits detection
        room_rent_match = re.search(r"\b(?:room\s+rent\s+limit|room\s+rent\s+capping|1%\s+of\s+sum\s+insured)\b", lower)
        room_rent_capped = bool(room_rent_match)

        # 2. Co-pay detection
        copay_match = re.search(r"\b(?:co-?pay(?:ment)?|(\d{1,2})%\s+co-?pay)\b", lower)
        copay_present = bool(copay_match)
        copay_pct = int(copay_match.group(1)) if copay_match and copay_match.group(1) else (20 if copay_present else 0)

        # 3. Waiting period detection
        waiting_match = re.search(r"\b(?:(\d)\s+years?\s+waiting\s+period|waiting\s+period\s+of\s+(\d+)\s+(?:months|years))\b", lower)
        waiting_years = int(waiting_match.group(1) or waiting_match.group(2) or 2) if waiting_match else 2

        # 4. Disease-wise sub-limits
        sublimit_match = re.search(r"\b(?:sub-?limits?|cataract\s+limit|capping\s+on)\b", lower)
        sublimits_present = bool(sublimit_match)

        # 5. Proportionate deduction clause
        prop_deduction = bool(re.search(r"\b(?:proportionate\s+deduction|associated\s+medical\s+expenses)\b", lower))

        # Score computations
        hidden_risk = 0
        if room_rent_capped:
            hidden_risk += 30
        if copay_present:
            hidden_risk += 25
        if sublimits_present:
            hidden_risk += 20
        if prop_deduction:
            hidden_risk += 15
        if waiting_years >= 3:
            hidden_risk += 10
        hidden_risk = min(100, hidden_risk)

        policy_safety_score = max(0, 100 - hidden_risk)
        transparency_score = 90 if (len(text) > 150) else 60
        claim_risk_score = min(100, int(hidden_risk * 0.9 + (20 if copay_present else 0)))

        red_flags = []
        if room_rent_capped:
            red_flags.append("Room Rent Capping Detected: Hospital bill claims may face proportionate deductions on doctor and ICU charges.")
        if copay_present:
            red_flags.append(f"Mandatory Co-Pay ({copay_pct}%): You must pay this percentage from your own pocket for every hospital admission.")
        if sublimits_present:
            red_flags.append("Specific Disease Sub-Limits: Common treatments (e.g. Cataract, Joint Replacement, Hernia) have capped payouts below the sum assured.")
        if prop_deduction:
            red_flags.append("Proportionate Deduction Clause: Upgrading room category reduces total claim settlement proportionally.")

        return {
            "policy_safety_score": policy_safety_score,
            "hidden_risk_score": hidden_risk,
            "transparency_score": transparency_score,
            "claim_risk_score": claim_risk_score,
            "safety_verdict": (
                "High Safety - Minimal Restrictive Covenants" if policy_safety_score >= 80 else
                "Moderate Safety - Review Sub-limits and Co-pay" if policy_safety_score >= 55 else
                "High Hidden Risk - Significant Deductions & Sub-limits"
            ),
            "clauses_detected": {
                "room_rent_capped": room_rent_capped,
                "copay_present": copay_present,
                "copay_percentage": copay_pct,
                "waiting_period_years": waiting_years,
                "disease_sublimits": sublimits_present,
                "proportionate_deduction": prop_deduction,
            },
            "red_flags": red_flags or ["No major restrictive covenants detected in the provided text."],
        }


class ClaimRiskAnalyzer:
    """Predicts likelihood of claim delays or rejections based on disclosure & policy terms."""

    @classmethod
    def analyze(
        cls,
        age: int,
        medical_conditions: str | list[str],
        policy_tenure_months: int = 12,
        is_pre_existing_declared: bool = True,
        is_network_hospital: bool = True,
        claim_type: str = "Cashless",
    ) -> dict[str, Any]:
        conditions = [medical_conditions] if isinstance(medical_conditions, str) else medical_conditions
        conditions_str = ", ".join(conditions).casefold()

        risk_score = 0
        delay_factors = []
        rejection_reasons = []

        # Disclosure compliance
        if not is_pre_existing_declared and any(c for c in conditions if c.strip()):
            risk_score += 60
            rejection_reasons.append("Non-disclosure of pre-existing condition violates utmost good faith (Section 45). High chance of claim rejection and policy cancellation.")

        # Waiting period exposure
        if policy_tenure_months < 24 and any(c in conditions_str for c in ("hypertension", "diabetes", "joint", "hernia", "cataract")):
            risk_score += 35
            delay_factors.append("Treatment falls within the statutory 24–48 month specific disease/pre-existing waiting period.")

        if policy_tenure_months < 1:
            risk_score += 40
            delay_factors.append("Initial 30-day waiting period active (only accidental emergencies covered).")

        # Network hospital cashless vs reimbursement
        if not is_network_hospital and claim_type == "Cashless":
            risk_score += 25
            delay_factors.append("Non-network hospital admission requires upfront payment and subsequent reimbursement claim filing.")

        risk_score = min(100, max(0, risk_score))
        risk_level = "High" if risk_score >= 60 else "Medium" if risk_score >= 30 else "Low"

        return {
            "claim_risk_score": risk_score,
            "risk_level": risk_level,
            "delay_factors": delay_factors or ["No significant delay factors identified."],
            "rejection_reasons": rejection_reasons or ["Standard documentation verification required."],
            "preventive_guidance": [
                "Always obtain pre-authorization at least 48 hours prior for planned hospitalizations.",
                "Ensure all discharge summaries explicitly declare diagnosis onset dates matching your proposal form.",
                "Collect all original itemized pharmacy bills and diagnostic investigation reports."
            ],
        }


class MisSellingDetectionService:
    """Audits recommended or purchased policies for suitability mismatches."""

    @classmethod
    def audit(
        cls,
        customer_age: int,
        has_dependents: bool,
        has_debt: bool,
        annual_income: float,
        policy_category: str,
        policy_subcategory: str,
        annual_premium: float,
    ) -> dict[str, Any]:
        subcat = policy_subcategory.strip().lower()
        cat = policy_category.strip().lower()
        flags = []
        severity = "None"

        # Case 1: Young, no dependents, no debt sold high-cost ULIP/Endowment/Child Plan
        if customer_age < 30 and not has_dependents and not has_debt:
            if subcat in ("child plan", "endowment plan"):
                flags.append("Child Plan recommended to an individual without children. Sub-optimal allocation of capital.")
                severity = "High"
            elif subcat == "ulip" and annual_premium > (annual_income * 0.15):
                flags.append("High-premium ULIP locks liquidity for 5 years with high upfront mortality deductions for a young earner.")
                severity = "Medium"

        # Case 2: Debt + Dependents sold wealth/investment plan without pure term cover
        if has_debt and has_dependents and subcat in ("ulip", "endowment plan", "whole life"):
            flags.append("Family has outstanding debt liabilities and dependent members. Selling low-cover investment plans without securing a pure high-cover Term Life baseline leaves the family unprotected.")
            severity = "Critical"

        # Case 3: Senior Citizen (age >= 60) sold pure term insurance
        if customer_age >= 60 and subcat == "term life":
            flags.append("Pure term insurance post 60 involves prohibitively high premiums and strict medical underwriting. Senior healthcare or pension annuity is actuarially superior.")
            severity = "High"

        # Case 4: Excessive Premium Mis-Selling (> 20% of income)
        if annual_income > 0 and (annual_premium / annual_income) > 0.20:
            flags.append(f"Annual premium represents {annual_premium/annual_income:.1%} of total annual income, creating an unsustainable lapse risk.")
            severity = "Critical" if severity != "Critical" else severity

        is_potential_mis_selling = len(flags) > 0

        return {
            "is_potential_mis_selling": is_potential_mis_selling,
            "mis_selling_severity": severity if is_potential_mis_selling else "Safe",
            "detected_concerns": flags,
            "advisory_verdict": (
                "Unsuitable Product Architecture Detected. Family protection priorities are compromised."
                if is_potential_mis_selling else
                "Policy aligns with actuarial profile and consumer protection guidelines."
            ),
            "corrective_recommendation": (
                "Re-allocate budget to a pure High-Cover Term Life policy (15–20x income) + Comprehensive Health Floater before committing to investment-linked insurance."
                if is_potential_mis_selling else "Proceed with proposal verification."
            ),
        }


class RenewalFraudChecker:
    """Screens messages for fraudulent policy renewal or refund scams."""

    @classmethod
    def check_message(cls, message_text: str) -> dict[str, Any]:
        text = message_text.strip().casefold()
        signals = []
        score = 0

        # OTP extraction
        if re.search(r"\b(?:otp|one[- ]time\s+password|verification\s+code|share\s+otp)\b", text):
            signals.append("OTP / Security Code Request Detected (Insures never ask for OTP to renew or process claims)")
            score += 45

        # Urgency & Panic Induction
        if re.search(r"\b(?:cancel(?:led)?\s+today|within\s+\d+\s+hours|immediate\s+suspension|last\s+chance|lapse\s+today)\b", text):
            signals.append("High-Pressure Urgency Language (Classic social engineering tactic)")
            score += 25

        # Unofficial payment links / UPI
        if re.search(r"\b(?:paytm\.me|wa\.me|tinyurl|bit\.ly|upi://|\.xyz|\.top|transfer\s+to\s+upi)\b", text):
            signals.append("Suspicious / Shortened Payment Link or Personal UPI ID")
            score += 35

        # Lapsed bonus / refund bait
        if re.search(r"\b(?:unclaimed\s+bonus|release\s+bonus|refund\s+amount|transfer\s+funds)\b", text):
            signals.append("Unclaimed Bonus / Refund Bait (Phishing lure)")
            score += 30

        score = min(100, score)
        probability = "High" if score >= 60 else "Medium" if score >= 30 else "Low"

        return {
            "fraud_probability": probability,
            "fraud_score": score,
            "detected_signals": signals or ["No known fraudulent keywords or urgency patterns detected."],
            "is_suspicious": score >= 30,
            "action_advice": (
                "DO NOT CLICK ANY LINKS OR SHARE OTP. Contact your insurer directly using official toll-free numbers listed on your original policy document."
                if score >= 30 else
                "Message appears to follow standard format, but always verify policy numbers on your official customer portal."
            ),
        }
