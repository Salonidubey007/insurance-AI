"""Azure OpenAI Agent Service for InsureAI.
Connects directly to the Azure OpenAI Agent deployment for grounded insurance advisory,
policy clause analysis, and anti-fraud detection.
"""
from __future__ import annotations

import logging
from typing import Any, Optional
import httpx
from app.config import get_settings

logger = logging.getLogger("insureai.azure_openai")


class AzureOpenAIService:
    @classmethod
    def get_config(cls) -> tuple[str, str, str]:
        settings = get_settings()
        endpoint = settings.AZURE_OPENAI_ENDPOINT or ""
        key = settings.AZURE_OPENAI_API_KEY or ""
        deployment = settings.AZURE_OPENAI_DEPLOYMENT or "insurance-copilot"
        return endpoint, key, deployment

    @classmethod
    def generate_response(
        cls,
        prompt: str,
        system_prompt: Optional[str] = None,
        timeout: float = 25.0,
    ) -> Optional[str]:
        """Calls the Azure OpenAI responses endpoint or chat completions."""
        endpoint, key, deployment = cls.get_config()
        if not key or not endpoint:
            return None

        # Try 1: Azure responses endpoint
        try:
            full_input = f"{system_prompt}\n\nUser Question: {prompt}" if system_prompt else prompt
            payload = {
                "model": deployment,
                "input": full_input,
            }
            headers = {
                "api-key": key,
                "Content-Type": "application/json",
            }
            with httpx.Client(timeout=timeout) as client:
                resp = client.post(endpoint, headers=headers, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    # Extract from output message list
                    output_items = data.get("output", [])
                    for item in reversed(output_items):
                        if item.get("type") == "message" and item.get("role") == "assistant":
                            for content_block in item.get("content", []):
                                if content_block.get("type") == "output_text":
                                    text = content_block.get("text", "").strip()
                                    if text:
                                        return text
        except Exception as exc:
            logger.warning("Azure OpenAI responses endpoint error: %s", exc)

        # Try 2: AzureOpenAI Chat Completions
        try:
            from openai import AzureOpenAI

            base_endpoint = endpoint.split("/openai")[0] + "/"
            client = AzureOpenAI(
                azure_endpoint=base_endpoint,
                api_key=key,
                api_version="2024-08-01-preview",
            )
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            completion = client.chat.completions.create(
                model=deployment,
                messages=messages,
                max_completion_tokens=600,
            )
            content = completion.choices[0].message.content
            if content and content.strip():
                return content.strip()
        except Exception as exc:
            logger.warning("AzureOpenAI chat completions fallback error: %s", exc)

        return None

    @classmethod
    def copilot_answer(
        cls,
        query: str,
        profile: dict[str, Any],
        grounding_data: dict[str, Any],
    ) -> str:
        """Generates hyper-personalized copilot response grounded in profile and actuarial HLV metrics."""
        system_prompt = (
            "You are the InsureAI Senior Insurance Actuary and Protection Advisor. "
            "Your answers MUST be strictly objective, factual, grounded in Indian insurance regulations (IRDAI), "
            "and tailored to the user's declared financial profile. "
            "NEVER mention any competitor commercial names. Keep answers concise, clear, and action-oriented."
        )

        user_context_prompt = (
            f"User Profile Context:\n"
            f"- Age: {profile.get('age', 30)}\n"
            f"- Annual Income: ₹{profile.get('annual_income', 0):,}\n"
            f"- Monthly Living Expenses: ₹{profile.get('monthly_expenses', 0):,}\n"
            f"- Existing Life Insurance Cover: ₹{profile.get('existing_life_cover', 0):,}\n"
            f"- Existing Health Cover: ₹{profile.get('existing_health_cover', 0):,}\n"
            f"- Outstanding Loans: ₹{profile.get('outstanding_loans', 0):,}\n"
            f"- Required Human Life Value (HLV): ₹{grounding_data.get('required_hlv', 0):,}\n"
            f"- Coverage Gap: ₹{grounding_data.get('coverage_gap', 0):,}\n"
            f"- Recommended Plan: {grounding_data.get('top_recommendation', 'Term Life / Comprehensive Health')}\n\n"
            f"Question: {query}\n\n"
            f"Provide an authoritative, empathetic, and clear advisory response."
        )

        ai_response = cls.generate_response(user_context_prompt, system_prompt=system_prompt)
        if ai_response:
            return ai_response

        # Fallback to deterministic grounded explanation if offline
        from app.services.copilot import InsuranceCopilotService
        return InsuranceCopilotService._deterministic_grounded_answer(query.lower(), profile, grounding_data)

    @classmethod
    def analyze_fraud_claim_llm(cls, message_text: str, sender: Optional[str] = None) -> dict[str, Any]:
        """Uses Azure OpenAI to analyze whether a text, call, or email is an insurance scam/fraud."""
        system_prompt = (
            "You are an Insurance Fraud & IRDAI Compliance Investigator. "
            "Analyze the following suspicious message, call transcript, or renewal notice for insurance fraud indicators "
            "(such as bogus bonuses, OTP theft, lapse threats, unverified payment links, or unauthorized agency claims). "
            "Return a clear verdict, risk score (0-100), key fraud indicators detected, and official IRDAI recommendations."
        )
        prompt = f"Sender/Caller: {sender or 'Unknown'}\nMessage/Claim Text:\n\"\"\"{message_text}\"\"\""

        ai_response = cls.generate_response(prompt, system_prompt=system_prompt)
        return {
            "ai_investigation": ai_response,
            "has_llm_analysis": bool(ai_response),
        }
