from typing import Any, Optional

from pydantic import BaseModel


class ProfileRiskResult(BaseModel):
    score: Optional[float] = None
    level: str
    top_risks: list[dict[str, Any]]
    factor_scores: dict[str, Optional[float]]
    data_completeness: float
