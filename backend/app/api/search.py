import re
from typing import List
from fastapi import APIRouter, Depends, Query
from app import csv_store
from app.schemas.policy import PolicyResponse
from app.api.deps import get_current_active_user

router = APIRouter(prefix="/api/search", tags=["Search"])


@router.get("", response_model=List[PolicyResponse])
async def search_policies(
    query: str = Query(..., min_length=2),
    top_k: int = Query(10, ge=1, le=50),
    current_user: dict = Depends(get_current_active_user),
):
    terms = set(re.findall(r"\w+", query.casefold()))
    ranked = []
    for policy in csv_store.list_policies():
        if not policy["is_active"]:
            continue
        text = " ".join(
            str(policy.get(field) or "")
            for field in ("policy_name", "provider", "category", "benefits", "description")
        ).casefold()
        score = sum(1 for term in terms if term in text)
        if score:
            ranked.append((score, policy))
    ranked.sort(key=lambda result: (-result[0], result[1]["premium"]))
    return [policy for _, policy in ranked[:top_k]]
