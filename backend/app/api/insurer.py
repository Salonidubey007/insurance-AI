from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app import csv_store
from app.api.deps import get_admin_user, get_company_admin_user
from app.schemas.insurer import (
    InsurerSubmissionResponse,
    PolicySubmissionCreate,
    SubmissionReviewRequest,
)

router = APIRouter(prefix="/api/insurer", tags=["Insurer Portal"])


@router.get(
    "/submissions",
    response_model=List[InsurerSubmissionResponse],
)
async def list_submissions(
    status: Optional[str] = Query(None, pattern="^(pending|approved|rejected)$"),
    actor: dict = Depends(get_company_admin_user),
):
    company_id = actor.get("company_id") if actor.get("role") == "company_admin" else None
    if actor.get("role") == "company_admin" and not company_id:
        raise HTTPException(status_code=403, detail="Your account is not linked to a company")
    return csv_store.list_insurer_submissions(company_id=company_id, status=status)


@router.post(
    "/submissions",
    response_model=InsurerSubmissionResponse,
    status_code=201,
)
async def submit_policy(
    data: PolicySubmissionCreate,
    actor: dict = Depends(get_company_admin_user),
):
    company_id = (
        int(actor["company_id"])
        if actor.get("role") == "company_admin" and actor.get("company_id")
        else data.company_id
    )
    if not company_id:
        raise HTTPException(status_code=403, detail="A company must be linked to the submission")
    if actor.get("role") == "company_admin" and data.company_id not in (None, company_id):
        raise HTTPException(status_code=403, detail="You can only submit policies for your company")
    if not csv_store.get_company(int(company_id)):
        raise HTTPException(status_code=404, detail="Company not found")
    if data.policy_id is not None:
        policy = csv_store.get_policy(data.policy_id)
        if not policy:
            raise HTTPException(status_code=404, detail="Policy not found")
        if policy.get("company_id") != int(company_id):
            raise HTTPException(status_code=403, detail="You can only modify your company's policies")

    record = csv_store.add_insurer_submission(
        submitted_by_user_id=int(actor["id"]),
        company_id=int(company_id),
        policy_data=data.model_dump(exclude={"policy_id", "company_id"}),
        policy_id=data.policy_id,
    )
    csv_store.add_audit_log(
        actor_user_id=int(actor["id"]),
        action="submit_policy",
        entity_type="insurer_submission",
        entity_id=record["id"],
        details={"company_id": company_id, "policy_id": data.policy_id},
    )
    return record


@router.patch(
    "/submissions/{submission_id}/review",
    response_model=InsurerSubmissionResponse,
)
async def review_submission(
    submission_id: int,
    review: SubmissionReviewRequest,
    actor: dict = Depends(get_admin_user),
):
    try:
        submission = csv_store.review_insurer_submission(
            submission_id,
            review.status,
            review.review_notes,
            reviewer_id=int(actor["id"]),
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    if submission is None:
        raise HTTPException(status_code=404, detail="Submission not found")
    csv_store.add_audit_log(
        actor_user_id=int(actor["id"]),
        action=f"review_{review.status}",
        entity_type="insurer_submission",
        entity_id=submission_id,
        details={"policy_id": submission.get("policy_id")},
    )
    return submission


@router.get("/insights")
async def get_provider_insights(actor: dict = Depends(get_company_admin_user)):
    company_id = actor.get("company_id")
    if not company_id:
        raise HTTPException(status_code=403, detail="Your account is not linked to an insurance provider")
    
    company = csv_store.get_company(int(company_id))
    policies = csv_store.list_policies(company_id=int(company_id))
    submissions = csv_store.list_insurer_submissions(company_id=int(company_id))
    
    active = [p for p in policies if p.get("is_active")]
    categories = {}
    premiums = []
    csrs = []
    for p in active:
        cat = p.get("category", "General")
        categories[cat] = categories.get(cat, 0) + 1
        if p.get("premium"):
            try: premiums.append(float(p["premium"]))
            except Exception: pass
        if p.get("claim_settlement_ratio"):
            try: csrs.append(float(p["claim_settlement_ratio"]))
            except Exception: pass

    avg_premium = round(sum(premiums) / len(premiums), 2) if premiums else 0.0
    avg_csr = round(sum(csrs) / len(csrs), 2) if csrs else 0.0

    return {
        "company_name": company.get("name") if company else "Provider Portal",
        "total_policies": len(policies),
        "active_policies": len(active),
        "pending_submissions": sum(1 for s in submissions if s.get("status") == "pending"),
        "approved_submissions": sum(1 for s in submissions if s.get("status") == "approved"),
        "rejected_submissions": sum(1 for s in submissions if s.get("status") == "rejected"),
        "category_distribution": categories,
        "average_premium": avg_premium,
        "average_csr": avg_csr,
    }
