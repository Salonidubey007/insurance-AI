from fastapi import APIRouter, Depends, HTTPException
from app import csv_store
from app.schemas.user import UserProfile, UserResponse
from app.api.deps import get_current_active_user

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.post("/profile", response_model=UserResponse)
async def update_profile(
    profile: UserProfile,
    current_user: dict = Depends(get_current_active_user),
):
    user = csv_store.update_user(
        current_user["id"],
        profile.model_dump(exclude_unset=True),
    )
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_active_user)):
    return current_user
