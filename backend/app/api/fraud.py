from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import Any, Optional

from app import csv_store
from app.api.deps import get_current_active_user
from app.schemas.fraud import FraudCheckRequest, PolicyAuthenticityRequest
from app.services.fraud.fraud_detector import FraudDetector
from app.services.fraud.fraud_education import FraudEducationService
from app.services.fraud.policy_authenticity import PolicyAuthenticityService
from app.services.azure_openai_service import AzureOpenAIService
from app.services.fraud.advanced_safety import (
    PolicySafetyScanner,
    ClaimRiskAnalyzer,
    MisSellingDetectionService,
    RenewalFraudChecker,
)


router = APIRouter(prefix="/api/fraud", tags=["Fraud Protection"])


class ScanPolicyRequest(BaseModel):
    document_text: str = Field(..., min_length=10, description="Brochure, policy terms, or quotation text")


class ClaimRiskRequest(BaseModel):
    age: int = Field(..., ge=18, le=120)
    medical_conditions: str | list[str] = Field(default="")
    policy_tenure_months: int = Field(default=12, ge=0)
    is_pre_existing_declared: bool = Field(default=True)
    is_network_hospital: bool = Field(default=True)
    claim_type: str = Field(default="Cashless")


class MisSellingRequest(BaseModel):
    customer_age: int = Field(..., ge=18, le=120)
    has_dependents: bool = Field(default=False)
    has_debt: bool = Field(default=False)
    annual_income: float = Field(default=0.0, ge=0)
    policy_category: str = Field(..., min_length=1)
    policy_subcategory: str = Field(..., min_length=1)
    annual_premium: float = Field(..., ge=0)


class RenewalCheckRequest(BaseModel):
    message_text: str = Field(..., min_length=5, description="SMS, Email, or WhatsApp text")


@router.get("/education")
async def get_fraud_prevention_guidance(
    _: dict = Depends(get_current_active_user),
):
    return {"guidance_keys": FraudEducationService.guidance()}


@router.post("/check")
async def check_scam_signals(
    request: FraudCheckRequest,
    current_user: dict = Depends(get_current_active_user),
):
    submitted_fields = request.model_dump()
    if not any(value.strip() for value in submitted_fields.values()):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Enter an agent or message detail to screen.",
        )
    result = FraudDetector.analyze(submitted_fields)
    
    # Run Azure OpenAI LLM fraud analysis on message content
    message_content = request.whatsapp_content or request.message or request.policy_information
    if message_content and len(message_content.strip()) >= 5:
        llm_res = AzureOpenAIService.analyze_fraud_claim_llm(
            message_text=message_content,
            sender=request.agent_name or request.phone or request.email or "Unverified Sender",
        )
        if llm_res.get("ai_investigation"):
            result["ai_investigation"] = llm_res["ai_investigation"]
            result["has_llm_analysis"] = True

    csv_store.add_fraud_check(
        int(current_user["id"]),
        {"check_type": "message_screen", "result": result},
    )
    return result


@router.post("/verify-policy")
async def check_policy_details(
    request: PolicyAuthenticityRequest,
    current_user: dict = Depends(get_current_active_user),
):
    known_providers = {
        str(policy.get("provider"))
        for policy in csv_store.list_policies()
        if policy.get("provider")
    }
    result = PolicyAuthenticityService.assess(
        policy_number=request.policy_number,
        provider=request.provider,
        coverage=request.coverage,
        premium=request.premium,
        description=request.description,
        known_providers=known_providers,
    )
    csv_store.add_fraud_check(
        int(current_user["id"]),
        {"check_type": "policy_consistency", "result": result},
    )
    return result


@router.post("/scan-policy")
async def scan_policy_document(
    request: ScanPolicyRequest,
    _: dict = Depends(get_current_active_user),
):
    return PolicySafetyScanner.scan(request.document_text)


@router.post("/claim-risk")
async def analyze_claim_rejection_risk(
    request: ClaimRiskRequest,
    _: dict = Depends(get_current_active_user),
):
    return ClaimRiskAnalyzer.analyze(
        age=request.age,
        medical_conditions=request.medical_conditions,
        policy_tenure_months=request.policy_tenure_months,
        is_pre_existing_declared=request.is_pre_existing_declared,
        is_network_hospital=request.is_network_hospital,
        claim_type=request.claim_type,
    )


@router.post("/mis-selling")
async def audit_mis_selling(
    request: MisSellingRequest,
    _: dict = Depends(get_current_active_user),
):
    return MisSellingDetectionService.audit(
        customer_age=request.customer_age,
        has_dependents=request.has_dependents,
        has_debt=request.has_debt,
        annual_income=request.annual_income,
        policy_category=request.policy_category,
        policy_subcategory=request.policy_subcategory,
        annual_premium=request.annual_premium,
    )


@router.post("/renewal-check")
async def check_renewal_fraud(
    request: RenewalCheckRequest,
    _: dict = Depends(get_current_active_user),
):
    return RenewalFraudChecker.check_message(request.message_text)
