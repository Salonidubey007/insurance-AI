from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class FeedbackCreate(BaseModel):
    policy_id: int
    feedback_type: str = Field(..., pattern="^(like|dislike|purchase)$")
    comment: Optional[str] = None

class FeedbackResponse(BaseModel):
    id: int
    user_id: int
    policy_id: int
    feedback_type: str
    comment: Optional[str] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
