import csv
from io import StringIO
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import ValidationError

from app import csv_store
from app.api.deps import get_admin_user
from app.schemas.admin import AdminRoleUpdate, AdminUserResponse
from app.schemas.policy import PolicyCreate

router = APIRouter(prefix="/api/admin", tags=["Administration"])
MAX_CSV_BYTES = 2_000_000
MAX_CSV_ROWS = 500


@router.get("/users", response_model=List[AdminUserResponse])
async def list_users(_: dict = Depends(get_admin_user)):
    return [
        {
            key: user.get(key)
            for key in ("id", "email", "full_name", "role", "company_id", "is_active", "created_at")
        }
        for user in csv_store.list_users()
    ]


@router.patch("/users/{user_id}/role", response_model=AdminUserResponse)
async def update_user_role(
    user_id: int,
    update: AdminRoleUpdate,
    actor: dict = Depends(get_admin_user),
):
    if update.role in {"admin", "superadmin"} and actor.get("role") != "superadmin":
        raise HTTPException(status_code=403, detail="Only a superadmin can assign administrative roles")
    if update.role == "company_admin":
        if update.company_id is None:
            raise HTTPException(status_code=422, detail="A company is required for a company admin")
        if not csv_store.get_company(update.company_id):
            raise HTTPException(status_code=404, detail="Company not found")
    elif update.company_id is not None:
        raise HTTPException(status_code=422, detail="A company can only be assigned to a company admin")

    updated = csv_store.update_user(
        user_id,
        {
            "role": update.role,
            "company_id": update.company_id if update.role == "company_admin" else "",
        },
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="User not found")
    csv_store.add_audit_log(
        actor_user_id=int(actor["id"]),
        action="update_user_role",
        entity_type="user",
        entity_id=user_id,
        details={"role": update.role, "company_id": update.company_id},
    )
    return {
        key: updated.get(key)
        for key in ("id", "email", "full_name", "role", "company_id", "is_active", "created_at")
    }


@router.get("/analytics")
async def get_admin_analytics(_: dict = Depends(get_admin_user)):
    policies = csv_store.list_policies()
    users = csv_store.list_users()
    companies = csv_store.list_companies()
    submissions = csv_store.list_insurer_submissions(status="pending")
    active_policies = [p for p in policies if p.get("is_active")]
    
    # Category popularity
    categories = {}
    for p in active_policies:
        cat = p.get("category", "General")
        categories[cat] = categories.get(cat, 0) + 1
        
    # Average CSR
    csrs = [float(p["claim_settlement_ratio"]) for p in active_policies if p.get("claim_settlement_ratio")]
    avg_csr = round(sum(csrs) / len(csrs), 2) if csrs else 0.0

    # User Protection Gap aggregates
    gaps = []
    hlvs = []
    for u in users:
        try:
            if u.get("monthly_expenses") and u.get("age"):
                from app.services.scoring.hlv_calculator import calculate_improved_hlv
                res = calculate_improved_hlv(
                    age=int(u.get("age", 30)),
                    monthly_expenses=float(u.get("monthly_expenses", 50000)),
                    existing_life_cover=float(u.get("existing_life_cover") or 0),
                    dependents=int(u.get("dependents", 2)),
                    loans=float(u.get("liabilities") or 0),
                    children_count=int(u.get("children_count") or 1),
                    city=str(u.get("city") or "tier_1"),
                )
                hlvs.append(res.get("recommended_hlv", 0))
                gaps.append(res.get("coverage_gap", 0))
        except Exception:
            pass

    avg_hlv = round(sum(hlvs) / len(hlvs), 2) if hlvs else 0.0
    avg_gap = round(sum(gaps) / len(gaps), 2) if gaps else 0.0

    return {
        "users_total": len(users),
        "users_active": sum(bool(user.get("is_active")) for user in users),
        "policies_total": len(policies),
        "policies_active": len(active_policies),
        "companies_active": sum(bool(company.get("is_active")) for company in companies),
        "pending_policy_submissions": len(submissions),
        "category_distribution": categories,
        "average_csr": avg_csr,
        "average_hlv": avg_hlv,
        "average_coverage_gap": avg_gap,
    }


@router.post("/policies/upload")
async def upload_policies_csv(
    request: Request,
    actor: dict = Depends(get_admin_user),
):
    body = await request.body()
    if len(body) > MAX_CSV_BYTES:
        raise HTTPException(status_code=413, detail="CSV exceeds the 2 MB upload limit")
    try:
        text = body.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=400, detail="CSV must be UTF-8 encoded") from exc

    reader = csv.DictReader(StringIO(text))
    required_headers = {"policy_name", "provider", "category", "premium", "coverage"}
    headers = set(reader.fieldnames or [])
    if not required_headers.issubset(headers):
        raise HTTPException(
            status_code=422,
            detail=f"CSV must include: {', '.join(sorted(required_headers))}",
        )

    policies = []
    for row_number, row in enumerate(reader, start=2):
        if row_number > MAX_CSV_ROWS + 1:
            raise HTTPException(status_code=413, detail=f"CSV cannot exceed {MAX_CSV_ROWS} policy rows")
        try:
            policies.append(PolicyCreate.model_validate(row).model_dump())
        except ValidationError as exc:
            raise HTTPException(
                status_code=422,
                detail={"row": row_number, "errors": exc.errors(include_url=False)},
            ) from exc
    if not policies:
        raise HTTPException(status_code=422, detail="CSV contains no policy rows")

    imported = csv_store.add_policies(policies)
    csv_store.add_audit_log(
        actor_user_id=int(actor["id"]),
        action="import_policies",
        entity_type="policy_catalog",
        entity_id=None,
        details={"rows_imported": len(imported)},
    )
    return {"imported_count": len(imported), "policies": imported}


@router.get("/analytics")
async def get_platform_analytics(
    _: dict = Depends(get_admin_user),
):
    users = csv_store.list_users()
    policies = csv_store.list_policies()

    # Category popularity from catalog
    cat_counts: dict[str, int] = {}
    for p in policies:
        cat = p.get("category") or "Other"
        cat_counts[cat] = cat_counts.get(cat, 0) + 1

    # User health scores and gap aggregation from real user profiles
    health_brackets = {"Good (70-100)": 0, "Moderate (50-69)": 0, "Needs Attention (0-49)": 0}
    total_gap = 0.0
    for u in users:
        cov = float(u.get("existing_life_cover") or 0)
        inc = float(u.get("annual_income") or 0)
        req = max(1_000_000.0, inc * 10)
        gap = max(0.0, req - cov)
        total_gap += gap
        score = min(100, int((cov / req) * 100)) if req > 0 else 50
        if score >= 70:
            health_brackets["Good (70-100)"] += 1
        elif score >= 50:
            health_brackets["Moderate (50-69)"] += 1
        else:
            health_brackets["Needs Attention (0-49)"] += 1

    # Most active / highest coverage policies
    top_policies = sorted(
        policies,
        key=lambda item: float(item.get("claim_settlement_ratio") or 0),
        reverse=True
    )[:6]

    return {
        "total_registered_users": len(users),
        "total_active_policies": len(policies),
        "total_cumulative_coverage_gap": round(total_gap, 2),
        "category_distribution": [
            {"category": k, "count": v} for k, v in cat_counts.items()
        ],
        "health_score_distribution": [
            {"bracket": k, "count": v} for k, v in health_brackets.items()
        ],
        "top_performing_policies": [
            {
                "id": p.get("id"),
                "policy_name": p.get("policy_name"),
                "provider": p.get("provider"),
                "category": p.get("category"),
                "claim_settlement_ratio": p.get("claim_settlement_ratio"),
            }
            for p in top_policies
        ],
        "data_source": "Aggregated from active platform CSV records; no mock data.",
    }

