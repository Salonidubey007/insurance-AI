from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from app import csv_store
from app.schemas.policy import PolicyCreate, PolicyResponse
from app.api.deps import get_current_active_user, get_admin_user

router = APIRouter(prefix="/api/policies", tags=["Policies"])


# ── Public (any logged-in user) ───────────────────────────────────────────────

@router.get("", response_model=List[PolicyResponse])
async def list_policies(
    category: Optional[str] = None,
    company_id: Optional[int] = None,
    min_premium: Optional[float] = None,
    max_premium: Optional[float] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_active_user),
):
    policies = [p for p in csv_store.list_policies() if p["is_active"]]
    if category:
        policies = [p for p in policies if p["category"].casefold() == category.casefold()]
    if company_id is not None:
        policies = [p for p in policies if p.get("company_id") == company_id]
    if min_premium is not None:
        policies = [p for p in policies if p["premium"] >= min_premium]
    if max_premium is not None:
        policies = [p for p in policies if p["premium"] <= max_premium]
    return policies[skip:skip + limit]


@router.get("/{policy_id}", response_model=PolicyResponse)
async def get_policy(
    policy_id: int,
    current_user: dict = Depends(get_current_active_user),
):
    policy = csv_store.get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    return policy


# ── Admin / Company-admin ─────────────────────────────────────────────────────

def _resolve_company_id(data_dict: dict, actor: dict) -> dict:
    """For company_admin, force company_id to their own. Superadmin/admin may set any."""
    if actor.get("role") == "company_admin":
        cid = actor.get("company_id")
        if not cid:
            raise HTTPException(status_code=403, detail="Your account is not linked to a company")
        data_dict["company_id"] = int(cid)
    return data_dict


@router.post("", response_model=PolicyResponse, status_code=201)
async def create_policy(
    data: PolicyCreate,
    actor: dict = Depends(get_admin_user),
):
    return csv_store.add_policy(data.model_dump())


@router.put("/{policy_id}", response_model=PolicyResponse)
async def update_policy(
    policy_id: int,
    data: PolicyCreate,
    actor: dict = Depends(get_admin_user),
):
    policy = csv_store.get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    updated = csv_store.update_policy(policy_id, data.model_dump())
    return updated


@router.delete("/{policy_id}", status_code=204)
async def delete_policy(
    policy_id: int,
    actor: dict = Depends(get_admin_user),
):
    policy = csv_store.get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    csv_store.delete_policy(policy_id)


class PolicyAnalyzeRequest(BaseModel):
    document_text: str = Field(..., min_length=10)
    policy_name: Optional[str] = "Uploaded Policy Document"


class PolicyAskRequest(BaseModel):
    document_text: str = Field(..., min_length=10)
    question: str = Field(..., min_length=3)


@router.post("/analyze")
async def analyze_policy_document(
    request: PolicyAnalyzeRequest,
    _: dict = Depends(get_current_active_user),
):
    from app.services.copilot import PolicyPdfAnalyzer
    return PolicyPdfAnalyzer.analyze_document(request.document_text, request.policy_name or "Uploaded Policy")


@router.post("/analyze-pdf")
async def analyze_policy_pdf(
    file: UploadFile = File(...),
    policy_name: Optional[str] = Form(None),
    _: dict = Depends(get_current_active_user),
):
    from app.services.copilot import PolicyPdfAnalyzer

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a valid .pdf policy document.")
    pdf_bytes = await file.read()
    if len(pdf_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF file size must be under 10 MB.")
    try:
        extracted_text, page_count = PolicyPdfAnalyzer.extract_text_from_pdf(pdf_bytes)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not read PDF file: {exc}") from exc
    if len(extracted_text.strip()) < 20:
        raise HTTPException(
            status_code=422,
            detail="No selectable text could be extracted from this PDF (it may be a scanned image). Please upload a text-based PDF or paste the policy text.",
        )
    resolved_name = (policy_name or file.filename.rsplit(".", 1)[0]).strip()
    return PolicyPdfAnalyzer.analyze_document(extracted_text, resolved_name, page_count=page_count)


@router.post("/ask-pdf")
async def ask_policy_document(
    request: PolicyAskRequest,
    _: dict = Depends(get_current_active_user),
):
    from app.services.copilot import PolicyPdfAnalyzer
    return PolicyPdfAnalyzer.answer_question(request.document_text, request.question)

