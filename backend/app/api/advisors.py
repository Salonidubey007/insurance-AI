from fastapi import APIRouter, Depends

from app.api.deps import get_current_active_user
from app.services.home_advisor import HomeAdvisorService

router = APIRouter(prefix="/api/advisors", tags=["Insurance Advisory"])


@router.get("/home")
async def assess_category_needs(
    current_user: dict = Depends(get_current_active_user),
):
    return HomeAdvisorService.assess(current_user)
