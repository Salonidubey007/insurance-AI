"""Request contracts for the deterministic fraud and policy-detail checks."""

from pydantic import BaseModel, Field


class FraudCheckRequest(BaseModel):
    agent_name: str = Field("", max_length=160)
    phone: str = Field("", max_length=40)
    email: str = Field("", max_length=254)
    message: str = Field("", max_length=8000)
    whatsapp_content: str = Field("", max_length=8000)
    policy_information: str = Field("", max_length=4000)


class PolicyAuthenticityRequest(BaseModel):
    policy_number: str = Field("", max_length=80)
    provider: str = Field("", max_length=200)
    coverage: float | None = Field(None, ge=0)
    premium: float | None = Field(None, ge=0)
    description: str = Field("", max_length=6000)
