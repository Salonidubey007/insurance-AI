from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.policy import PolicyCreate


class PolicySubmissionCreate(PolicyCreate):
    policy_id: Optional[int] = Field(None, gt=0)
    company_id: Optional[int] = Field(None, gt=0)


class SubmissionReviewRequest(BaseModel):
    status: Literal["approved", "rejected"]
    review_notes: Optional[str] = Field(None, max_length=2000)


class InsurerSubmissionResponse(BaseModel):
    id: int
    submitted_by_user_id: int
    company_id: int
    policy_id: Optional[int] = None
    policy_data: dict[str, Any]
    status: Literal["pending", "approved", "rejected"]
    review_notes: Optional[str] = None
    reviewed_by_user_id: Optional[int] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
