from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=100)
    user_type: str = Field(
        "Individual Customer",
        pattern="^(Customer|Individual Customer|Family Customer|Corporate Customer|SME Customer)$",
    )

class UserProfile(BaseModel):
    full_name: Optional[str] = None
    age: Optional[int] = Field(None, ge=18, le=120)
    gender: Optional[str] = None
    marital_status: Optional[str] = None
    country: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    location_tier: Optional[str] = Field("Urban", pattern="^(Metro|Urban|Semi Urban|Rural)$")
    dependents: Optional[int] = Field(0, ge=0)
    spouse_count: Optional[int] = Field(0, ge=0, le=1)
    children_count: Optional[int] = Field(0, ge=0, le=10)
    parent_dependents: Optional[int] = Field(0, ge=0, le=10)
    occupation: Optional[str] = None
    annual_income: Optional[float] = Field(None, ge=0)
    monthly_expenses: Optional[float] = Field(None, ge=0)   # actual monthly household expenses
    monthly_emi: Optional[float] = Field(None, ge=0)        # monthly loan EMI
    outstanding_loans: Optional[float] = Field(None, ge=0)  # total outstanding debt balance
    savings: Optional[float] = Field(None, ge=0)             # liquid savings, separate from investments
    existing_investments: Optional[float] = Field(None, ge=0)
    existing_life_cover: Optional[float] = Field(None, ge=0)
    existing_health_cover: Optional[float] = Field(None, ge=0)
    existing_motor_cover: Optional[str] = None
    existing_corporate_benefits: Optional[str] = None
    industry_type: Optional[str] = None
    annual_turnover: Optional[float] = Field(None, ge=0)
    employee_count: Optional[int] = Field(None, ge=0)
    business_assets: Optional[float] = Field(None, ge=0)
    fleet_size: Optional[int] = Field(None, ge=0)
    business_location: Optional[str] = None
    education_years: Optional[int] = Field(None, ge=0, le=50)
    city: Optional[str] = None
    existing_policies: Optional[str] = None
    medical_conditions: Optional[str] = None
    bmi: Optional[float] = Field(None, ge=10, le=80)
    smoker: Optional[bool] = None
    alcohol_use: Optional[bool] = None
    family_history: Optional[bool] = None
    diabetes: Optional[bool] = None
    hypertension: Optional[bool] = None
    asthma: Optional[bool] = None
    heart_disease: Optional[bool] = None
    cancer_history: Optional[bool] = None
    kidney_disease: Optional[bool] = None
    stroke_history: Optional[bool] = None
    risk_appetite: Optional[str] = Field("Medium", pattern="^(Low|Medium|High)$")
    insurance_goals: Optional[str] = None
    user_type: Optional[str] = Field(
        "Customer",
        pattern="^(Customer|Individual Customer|Family Customer|Corporate Customer|SME Customer)$",
    )

class UserResponse(UserBase):
    id: int
    company_id: Optional[int] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    marital_status: Optional[str] = None
    country: Optional[str] = None
    state: Optional[str] = None
    location_tier: Optional[str] = "Urban"
    dependents: int = 0
    spouse_count: int = 0
    children_count: int = 0
    parent_dependents: int = 0
    occupation: Optional[str] = None
    annual_income: Optional[float] = None
    monthly_expenses: Optional[float] = None
    monthly_emi: Optional[float] = None
    outstanding_loans: Optional[float] = None
    savings: Optional[float] = None
    existing_investments: Optional[float] = None
    existing_life_cover: Optional[float] = None
    existing_health_cover: Optional[float] = None
    existing_motor_cover: Optional[str] = None
    existing_corporate_benefits: Optional[str] = None
    industry_type: Optional[str] = None
    annual_turnover: Optional[float] = None
    employee_count: Optional[int] = None
    business_assets: Optional[float] = None
    fleet_size: Optional[int] = None
    business_location: Optional[str] = None
    education_years: Optional[int] = None
    city: Optional[str] = None
    existing_policies: Optional[str] = None
    medical_conditions: Optional[str] = None
    bmi: Optional[float] = None
    smoker: Optional[bool] = None
    alcohol_use: Optional[bool] = None
    family_history: Optional[bool] = None
    diabetes: Optional[bool] = None
    hypertension: Optional[bool] = None
    asthma: Optional[bool] = None
    heart_disease: Optional[bool] = None
    cancer_history: Optional[bool] = None
    kidney_disease: Optional[bool] = None
    stroke_history: Optional[bool] = None
    risk_appetite: str = "Medium"
    insurance_goals: Optional[str] = None
    user_type: str = "Customer"
    role: str = "user"
    is_active: bool = True
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class LoginOtpChallenge(BaseModel):
    otp_required: bool = True
    message: str = "Enter the verification code sent to your email."


class LoginOtpVerification(BaseModel):
    email: EmailStr
    code: str = Field(..., pattern="^[0-9]{6}$")


class TokenData(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None
    role: Optional[str] = None
