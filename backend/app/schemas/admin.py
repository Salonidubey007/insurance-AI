from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


class AdminRoleUpdate(BaseModel):
    role: Literal["user", "company_admin", "admin", "superadmin"]
    company_id: Optional[int] = Field(None, gt=0)


class AdminUserResponse(BaseModel):
    id: int
    email: str
    full_name: Optional[str] = None
    role: str
    company_id: Optional[int] = None
    is_active: bool
    created_at: datetime
