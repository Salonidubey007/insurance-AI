from typing import List
from fastapi import APIRouter, Depends, HTTPException
from app import csv_store
from app.schemas.feedback import FeedbackCreate, FeedbackResponse
from app.api.deps import get_current_active_user

router = APIRouter(prefix="/api/feedback", tags=["Feedback"])


@router.post("", response_model=FeedbackResponse, status_code=201)
async def submit_feedback(
    feedback_data: FeedbackCreate,
    current_user: dict = Depends(get_current_active_user),
):
    if csv_store.get_policy(feedback_data.policy_id) is None:
        raise HTTPException(status_code=404, detail="Policy not found")
    return csv_store.add_feedback({
        "user_id": current_user["id"],
        "policy_id": feedback_data.policy_id,
        "feedback_type": feedback_data.feedback_type,
        "comment": feedback_data.comment,
    })


@router.get("", response_model=List[FeedbackResponse])
async def get_user_feedback(
    current_user: dict = Depends(get_current_active_user),
):
    return csv_store.list_feedback(current_user["id"])
