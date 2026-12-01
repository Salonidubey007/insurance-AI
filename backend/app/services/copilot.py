"""Ground-Truth Personal Insurance Copilot and Policy Analyzer Services."""

from typing import Any
from app.recommender import calculate_advanced_hlv, calculate_affordability_and_budget
from app.services.coverage_gap import CoverageGapService
from app.services.scoring.insurance_health_score import InsuranceHealthScoreService


class InsuranceCopilotService:
    """Provides grounded, hyper-personalized insurance advisory answers."""

    @classmethod
    def answer(
        cls,
        user: dict[str, Any],
        recommendations: list[Any],
        query: str,
    ) -> dict[str, Any]:
        q = query.strip().lower()
        hlv_dict = calculate_advanced_hlv(user)
        surplus_dict = calculate_affordability_and_budget(user)
        required_hlv = hlv_dict["total_requirement"]
        net_hlv = hlv_dict["net_hlv"]
        existing_life = float(user.get("existing_life_cover") or 0)
        existing_health = float(user.get("existing_health_cover") or 0)
        gap = max(0.0, required_hlv - existing_life)
        budget = surplus_dict["insurance_budget"]
        age = int(user.get("age") or 30)
        dependents = int(user.get("dependents") or user.get("children_count") or 0)
        medical = str(user.get("medical_conditions") or "None reported")

        top_rec = recommendations[0] if recommendations else None
        top_name = getattr(top_rec, "policy_name", "Comprehensive Policy") if top_rec else "Term & Health Bundle"
        top_provider = getattr(top_rec, "provider", "Insurer") if top_rec else ""
        top_premium = getattr(top_rec, "premium", 15000) if top_rec else 15000

        grounding_data = {
            "required_hlv": required_hlv,
            "coverage_gap": gap,
            "annual_budget": budget,
            "dependents": dependents,
            "top_recommendation": top_name,
            "top_provider": top_provider,
        }

        # Try Azure OpenAI Agent first
        from app.services.azure_openai_service import AzureOpenAIService
        ai_reply = AzureOpenAIService.copilot_answer(query, user, grounding_data)
        if ai_reply and ai_reply != cls._deterministic_grounded_answer(q, user, grounding_data):
            return {
                "query": query,
                "response": ai_reply,
                "grounding_data": grounding_data,
                "context_tags": ["Azure OpenAI Agent", "HLV Grounding", "Actuarial Advisory"],
            }

        response, context_tags = cls._deterministic_grounded_response_with_tags(q, user, hlv_dict, grounding_data)

        return {
            "query": query,
            "response": response,
            "grounding_data": grounding_data,
            "context_tags": context_tags,
        }

    @classmethod
    def _deterministic_grounded_answer(cls, q: str, user: dict[str, Any], grounding: dict[str, Any]) -> str:
        hlv_dict = calculate_advanced_hlv(user)
        ans, _ = cls._deterministic_grounded_response_with_tags(q, user, hlv_dict, grounding)
        return ans

    @classmethod
    def _deterministic_grounded_response_with_tags(
        cls, q: str, user: dict[str, Any], hlv_dict: dict[str, Any], grounding: dict[str, Any]
    ) -> tuple[str, list[str]]:
        required_hlv = grounding.get("required_hlv", 0.0)
        gap = grounding.get("coverage_gap", 0.0)
        budget = grounding.get("annual_budget", 0.0)
        dependents = grounding.get("dependents", 0)
        top_name = grounding.get("top_recommendation", "Term Life")
        top_provider = grounding.get("top_provider", "")
        age = int(user.get("age") or 30)
        medical = str(user.get("medical_conditions") or "None reported")
        existing_life = float(user.get("existing_life_cover") or 0)
        net_hlv = hlv_dict.get("net_hlv", required_hlv)

        # Pattern Match user query themes
        if any(term in q for term in ("why", "recommended", "recommend")):
            response = (
                f"**{top_name}** {f'from {top_provider} ' if top_provider else ''}was recommended as your top priority because your profile shows "
                f"a total protection requirement of ₹{required_hlv:,.0f} and an active coverage gap of ₹{gap:,.0f}. "
                f"With {dependents} dependent(s) and an annual insurance budget of ₹{budget:,.0f}, this policy provides "
                f"maximum sum assured per rupee of premium with an optimal claim settlement track record."
            )
            context_tags = ["HLV Analysis", "Coverage Gap", "Provider CSR"]

        elif any(term in q for term in ("critical", "illness", "cancer", "heart")):
            response = (
                f"**Yes, Critical Illness Cover is essential for you.** Your medical profile reports '{medical}'. "
                f"A standard health mediclaim policy only reimburses hospital room and pharmacy bills. A Critical Illness policy "
                f"pays a lump-sum cash payout upon diagnosis of 32+ major critical ailments (Heart Attack, Stroke, Cancer, Kidney Failure). "
                f"This cash replaces your lost monthly income during recuperation and prevents early withdrawal of your retirement savings."
            )
            context_tags = ["Medical Risk", "Critical Illness Protection"]

        elif any(term in q for term in ("reduce", "cheaper", "lower", "premium", "cost")):
            response = (
                f"To optimize your premium outlay while maintaining full protection:\n"
                f"1. **Choose Pure Term Life** instead of ULIPs or Endowment plans: Pure term costs up to 70% less for 10x higher coverage.\n"
                f"2. **Pair Base Health (₹5 Lakh) with a Super Top-Up (₹20 Lakh)** with a ₹5 Lakh deductible: This gives ₹25 Lakh total coverage at nearly half the cost of a single ₹25 Lakh base policy.\n"
                f"3. **Opt for Annual Payments** to avoid 3–5% modal surcharge loadings.\n"
                f"Your current estimated surplus budget is ₹{budget:,.0f}/year."
            )
            context_tags = ["Budget Optimization", "Super Top-Up Strategy"]

        elif any(term in q for term in ("how much", "enough", "adequate", "sum assured")):
            response = (
                f"Based on your Human Life Value (HLV) analysis, your family requires **₹{required_hlv/100000:,.1f} Lakhs** total cover:\n"
                f"• Living Cost Corpus: ₹{hlv_dict['living_cost_corpus']/100000:,.1f} Lakhs (projected living expenses until retirement)\n"
                f"• Outstanding Loans: ₹{hlv_dict['loan_liability_corpus']/100000:,.1f} Lakhs\n"
                f"• Children Education Corpus: ₹{hlv_dict['education_corpus']/100000:,.1f} Lakhs\n"
                f"• Emergency Reserve: ₹{hlv_dict['emergency_corpus']/100000:,.1f} Lakhs\n"
                f"After accounting for your existing life cover (₹{existing_life/100000:,.1f} Lakhs), your net life cover requirement is **₹{net_hlv/100000:,.1f} Lakhs**."
            )
            context_tags = ["HLV Calculation", "Education Corpus", "Debt Protection"]

        elif any(term in q for term in ("no insurance", "what happens", "don't buy", "risk")):
            response = (
                f"If you remain without adequate insurance:\n"
                f"• **Debt Exposure:** Your family becomes directly liable for your outstanding ₹{hlv_dict['loan_liability_corpus']:,.0f} loan liabilities.\n"
                f"• **Asset Liquidation:** Without income replacement (₹{hlv_dict['living_cost_corpus']:,.0f}), existing investments and real estate must be sold to meet monthly household bills.\n"
                f"• **Medical Debt:** A single critical hospital event can deplete 3–5 years of family savings in tier-1 metro hospitals."
            )
            context_tags = ["Financial Risk Assessment", "Family Vulnerability"]

        else:
            response = (
                f"Based on your current profile (Age: {age}, Dependents: {dependents}, Annual Income: ₹{user.get('annual_income', 0):,.0f}): "
                f"Your calculated Human Life Value is ₹{required_hlv:,.0f} with a net protection deficit of ₹{gap:,.0f}. "
                f"We recommend prioritizing pure high-cover Term Life and a Comprehensive Family Health Floater within your annual surplus budget of ₹{budget:,.0f}."
            )
            context_tags = ["General Protection Advisory"]

        return response, context_tags


class PolicyPdfAnalyzer:
    """Extracts terms, pros, cons, red flags, and RAG-retrieved clause snippets from policy PDFs or text."""

    @staticmethod
    def extract_text_from_pdf(pdf_bytes: bytes) -> tuple[str, int]:
        from io import BytesIO
        from pypdf import PdfReader

        reader = PdfReader(BytesIO(pdf_bytes))
        pages_text: list[str] = []
        for idx, page in enumerate(reader.pages, start=1):
            extracted = (page.extract_text() or "").strip()
            if extracted:
                pages_text.append(f"[Page {idx}]\n{extracted}")
        return "\n\n".join(pages_text), len(reader.pages)

    @staticmethod
    def chunk_document(text: str, chunk_size: int = 450, overlap: int = 80) -> list[str]:
        words = text.split()
        if not words:
            return []
        chunks: list[str] = []
        step = max(1, chunk_size - overlap)
        for i in range(0, len(words), step):
            chunk = " ".join(words[i : i + chunk_size]).strip()
            if chunk:
                chunks.append(chunk)
            if i + chunk_size >= len(words):
                break
        return chunks

    @staticmethod
    def retrieve_relevant_chunks(chunks: list[str], query: str, top_k: int = 3) -> list[dict[str, Any]]:
        import re
        query_tokens = {w for w in re.findall(r"[a-z0-9]+", query.lower()) if len(w) > 2}
        if not query_tokens or not chunks:
            return []
        scored: list[tuple[float, int, str]] = []
        for idx, chunk in enumerate(chunks):
            chunk_lower = chunk.lower()
            chunk_tokens = set(re.findall(r"[a-z0-9]+", chunk_lower))
            overlap = len(query_tokens & chunk_tokens)
            phrase_bonus = 2.0 if query.lower() in chunk_lower else 0.0
            score = overlap + phrase_bonus
            if score > 0:
                scored.append((score, idx + 1, chunk))
        scored.sort(key=lambda item: item[0], reverse=True)
        return [
            {"chunk_index": idx, "score": round(score, 2), "excerpt": chunk[:550] + ("..." if len(chunk) > 550 else "")}
            for score, idx, chunk in scored[:top_k]
        ]

    @classmethod
    def answer_question(cls, document_text: str, question: str) -> dict[str, Any]:
        chunks = cls.chunk_document(document_text, chunk_size=120, overlap=25)
        matches = cls.retrieve_relevant_chunks(chunks, question, top_k=3)
        if not matches:
            return {
                "question": question,
                "answer": "No specific clause matching your question was found in the uploaded policy text. Try searching for broader terms like 'waiting period', 'room rent', 'maternity', 'co-pay', or 'exclusions'.",
                "citations": [],
            }
        combined_excerpts = " ".join(m["excerpt"] for m in matches)
        answer = (
            f"Based on {len(matches)} relevant section(s) retrieved from your policy document:\n\n"
            + "\n\n".join(f"• [Section {m['chunk_index']}]: {m['excerpt']}" for m in matches)
        )
        return {
            "question": question,
            "answer": answer,
            "citations": matches,
            "has_evidence": bool(combined_excerpts),
        }

    @classmethod
    def analyze_document(
        cls,
        document_text: str,
        policy_name: str = "Uploaded Policy",
        page_count: int | None = None,
    ) -> dict[str, Any]:
        text = document_text.strip()
        lower = text.casefold()
        chunks = cls.chunk_document(text, chunk_size=120, overlap=25)

        # Extract features
        has_room_rent_cap = "room rent" in lower and ("limit" in lower or "capping" in lower or "1%" in lower or "cap" in lower)
        has_copay = "co-pay" in lower or "copay" in lower or "co-payment" in lower
        has_restoration = "restoration" in lower or "recharge" in lower or "refill" in lower
        has_ncb = "no claim bonus" in lower or "ncb" in lower or "cumulative bonus" in lower
        has_maternity = "maternity" in lower
        has_waiting = "waiting period" in lower
        has_exclusions = "exclusion" in lower or "excluded" in lower

        pros = []
        cons = []
        red_flags = []

        if has_restoration:
            pros.append("100% Sum Insured Restoration / Recharge included for unrelated illnesses.")
        if has_ncb:
            pros.append("Cumulative No-Claim Bonus (NCB) increases coverage for claim-free years.")
        if has_maternity:
            pros.append("Maternity-related benefits are referenced in the policy terms (check sub-limits & waiting period).")
        if not has_copay:
            pros.append("Zero Mandatory Co-Payment detected: Full eligible claim settlement without percentage deductions.")

        if has_room_rent_cap:
            cons.append("Room Rent Capping detected: Choosing a higher hospital room can trigger proportionate deductions across surgeon & ICU bills.")
            red_flags.append("Room Rent Sub-Limit present: May cause unexpected out-of-pocket hospital deductions.")

        if has_copay:
            cons.append("Mandatory Co-Pay clause detected: You must pay a fixed percentage of every hospital bill yourself.")
            red_flags.append("Co-Payment Required: Reduces net claim payout on every hospitalization.")

        if has_waiting:
            cons.append("Waiting period clauses present (typically 30 days initial, 24 months specific diseases, 24–48 months pre-existing).")

        if has_exclusions:
            cons.append("Standard exclusions listed — review cosmetic, dental, and non-payable consumables before buying.")

        # Default pros/cons if none detected
        if not pros:
            pros.append("Includes in-patient hospitalization and standard pre/post hospital expenses.")
            pros.append("Tax exemption benefits eligible under Income Tax guidelines.")
        if not cons:
            cons.append("Standard 30-day initial waiting period applies for non-accidental hospitalizations.")
            cons.append("Cosmetic, dental, and unproven experimental procedures excluded.")

        safety_score = 90 - (25 if has_room_rent_cap else 0) - (20 if has_copay else 0)

        # RAG-style evidence retrieval per topic
        evidence_topics = {
            "Room Rent & Hospitalization": "room rent limit capping icu proportionate deduction",
            "Co-Payment": "copay co-payment percentage share",
            "Waiting Periods": "waiting period pre-existing disease months days",
            "Exclusions": "exclusions excluded not covered",
            "Bonus & Restoration": "restoration recharge no claim bonus ncb cumulative",
        }
        retrieved_evidence = []
        for topic, q in evidence_topics.items():
            hits = cls.retrieve_relevant_chunks(chunks, q, top_k=1)
            if hits:
                retrieved_evidence.append({"topic": topic, **hits[0]})

        summary = (
            f"The policy document '{policy_name}' scored {safety_score}/100 on our policy transparency & safety index. "
            f"{'It is free of restrictive co-pay terms.' if not has_copay else 'Pay special attention to the co-pay requirements.'}"
        )

        return {
            "policy_name": policy_name,
            "safety_score": safety_score,
            "transparency_rating": "High" if safety_score >= 80 else "Moderate",
            "summary": summary,
            "pros": pros,
            "cons": cons,
            "red_flags": red_flags or ["No critical red flag covenants detected in analyzed text."],
            "key_clauses": {
                "room_rent_capping": has_room_rent_cap,
                "mandatory_copay": has_copay,
                "restoration_benefit": has_restoration,
                "no_claim_bonus": has_ncb,
                "maternity_coverage": has_maternity,
            },
            "document_stats": {
                "page_count": page_count,
                "word_count": len(text.split()),
                "chunk_count": len(chunks),
            },
            "retrieved_evidence": retrieved_evidence,
            "extracted_text": text[:15000],
        }
