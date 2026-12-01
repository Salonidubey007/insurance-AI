from typing import List, Literal, Optional
from pydantic import BaseModel, Field
from app.schemas.recommendation import RecommendationScore

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    language: Literal["en", "hi"] = "en"

class ChatResponse(BaseModel):
    response: str
    recommended_policies: Optional[List[RecommendationScore]] = None
    conversation_id: str
