from typing import List
from fastapi import APIRouter, Depends, HTTPException
from app.db import store
from app.schemas.company import CompanyCreate, CompanyUpdate, CompanyOut
from app.api.deps import get_current_active_user, get_superadmin_user

router = APIRouter(prefix="/api/companies", tags=["Companies"])


@router.get("", response_model=List[CompanyOut])
async def list_companies(_: dict = Depends(get_current_active_user)):
    return [c for c in store.list_companies() if c["is_active"]]


@router.get("/{company_id}", response_model=CompanyOut)
async def get_company(company_id: int, _: dict = Depends(get_current_active_user)):
    company = store.get_company(company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company


@router.post("", response_model=CompanyOut, status_code=201)
async def create_company(
    data: CompanyCreate,
    _: dict = Depends(get_superadmin_user),
):
    if store.get_company_by_name(data.name):
        raise HTTPException(status_code=409, detail="Company name already exists")
    return store.add_company(data.model_dump())


@router.put("/{company_id}", response_model=CompanyOut)
async def update_company(
    company_id: int,
    data: CompanyUpdate,
    _: dict = Depends(get_superadmin_user),
):
    company = store.update_company(company_id, data.model_dump(exclude_none=True))
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company


@router.get("/{company_id}/policies")
async def company_policies(
    company_id: int,
    _: dict = Depends(get_current_active_user),
):
    return store.list_policies_by_company(company_id)
