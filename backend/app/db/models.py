from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    Numeric,
    Unicode as String,
    UnicodeText as Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Company(Base):
    __tablename__ = "companies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    email: Mapped[str | None] = mapped_column(String(255))
    website: Mapped[str | None] = mapped_column(Text)
    description: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now, nullable=False)


class User(Base):
    __tablename__ = "users"
    __table_args__ = (Index("ix_users_email", "email"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str | None] = mapped_column(Text)
    age: Mapped[int | None] = mapped_column(Integer)
    gender: Mapped[str | None] = mapped_column(String(20))
    marital_status: Mapped[str | None] = mapped_column(String(20))
    location_tier: Mapped[str] = mapped_column(String(30), default="Urban", nullable=False)
    dependents: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    spouse_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    children_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    parent_dependents: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    occupation: Mapped[str | None] = mapped_column(String(100))
    annual_income: Mapped[Decimal | None] = mapped_column(Numeric(15, 2))
    monthly_expenses: Mapped[Decimal | None] = mapped_column(Numeric(15, 2))
    monthly_emi: Mapped[Decimal | None] = mapped_column(Numeric(15, 2))
    outstanding_loans: Mapped[Decimal | None] = mapped_column(Numeric(15, 2))
    savings: Mapped[Decimal | None] = mapped_column(Numeric(15, 2))
    existing_investments: Mapped[Decimal | None] = mapped_column(Numeric(15, 2))
    existing_life_cover: Mapped[Decimal | None] = mapped_column(Numeric(15, 2))
    existing_health_cover: Mapped[Decimal | None] = mapped_column(Numeric(15, 2))
    existing_motor_cover: Mapped[str | None] = mapped_column(Text)
    existing_corporate_benefits: Mapped[str | None] = mapped_column(Text)
    industry_type: Mapped[str | None] = mapped_column(String(100))
    annual_turnover: Mapped[Decimal | None] = mapped_column(Numeric(15, 2), default=0)
    employee_count: Mapped[int | None] = mapped_column(Integer, default=0)
    business_assets: Mapped[Decimal | None] = mapped_column(Numeric(15, 2), default=0)
    fleet_size: Mapped[int | None] = mapped_column(Integer, default=0)
    business_location: Mapped[str | None] = mapped_column(String(255))
    education_years: Mapped[int | None] = mapped_column(Integer)
    country: Mapped[str | None] = mapped_column(String(100))
    state: Mapped[str | None] = mapped_column(String(100))
    city: Mapped[str | None] = mapped_column(String(100))
    existing_policies: Mapped[str | None] = mapped_column(Text)
    medical_conditions: Mapped[str | None] = mapped_column(Text)
    bmi: Mapped[Decimal | None] = mapped_column(Numeric(4, 1))
    smoker: Mapped[bool | None] = mapped_column(Boolean)
    alcohol_use: Mapped[bool | None] = mapped_column(Boolean)
    family_history: Mapped[bool | None] = mapped_column(Boolean)
    diabetes: Mapped[bool | None] = mapped_column(Boolean)
    hypertension: Mapped[bool | None] = mapped_column(Boolean)
    asthma: Mapped[bool | None] = mapped_column(Boolean)
    heart_disease: Mapped[bool | None] = mapped_column(Boolean)
    cancer_history: Mapped[bool | None] = mapped_column(Boolean)
    kidney_disease: Mapped[bool | None] = mapped_column(Boolean)
    stroke_history: Mapped[bool | None] = mapped_column(Boolean)
    risk_appetite: Mapped[str] = mapped_column(String(20), default="Medium", nullable=False)
    insurance_goals: Mapped[str | None] = mapped_column(Text)
    user_type: Mapped[str] = mapped_column(String(50), default="Customer", nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="user", nullable=False)
    company_id: Mapped[int | None] = mapped_column(
        ForeignKey("companies.id", ondelete="SET NULL"),
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now, nullable=False)


class Policy(Base):
    __tablename__ = "policies"
    __table_args__ = (Index("ix_policies_category", "category"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    company_id: Mapped[int | None] = mapped_column(
        ForeignKey("companies.id", ondelete="SET NULL"),
    )
    policy_name: Mapped[str] = mapped_column(String(255), nullable=False)
    provider: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    subcategory: Mapped[str | None] = mapped_column(String(100))
    premium: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    coverage: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    claim_settlement_ratio: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    network_hospitals: Mapped[int | None] = mapped_column(Integer)
    waiting_period_days: Mapped[int | None] = mapped_column(Integer)
    copay_percentage: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    room_rent_limit_percentage: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    restoration_benefit: Mapped[bool | None] = mapped_column(Boolean)
    no_claim_bonus: Mapped[bool | None] = mapped_column(Boolean)
    customer_service_score: Mapped[Decimal | None] = mapped_column(Numeric(3, 2))
    premium_paying_term_years: Mapped[int | None] = mapped_column(Integer)
    policy_term_years: Mapped[int | None] = mapped_column(Integer)
    maturity_benefit: Mapped[str | None] = mapped_column(Text)
    death_benefit: Mapped[str | None] = mapped_column(Text)
    tax_benefit: Mapped[str | None] = mapped_column(Text)
    policy_definition: Mapped[str | None] = mapped_column(Text)
    target_audience: Mapped[str | None] = mapped_column(Text)
    benefits: Mapped[str | None] = mapped_column(Text)
    eligibility_criteria: Mapped[str | None] = mapped_column(Text)
    description: Mapped[str | None] = mapped_column(Text)
    exclusions: Mapped[str | None] = mapped_column(Text)
    coverage_details: Mapped[str | None] = mapped_column(Text)
    covered_conditions: Mapped[str | None] = mapped_column(Text)
    riders: Mapped[str | None] = mapped_column(Text)
    min_entry_age: Mapped[int | None] = mapped_column(Integer)
    max_entry_age: Mapped[int | None] = mapped_column(Integer)
    family_coverage: Mapped[bool | None] = mapped_column(Boolean)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now, nullable=False)


class Feedback(Base):
    __tablename__ = "feedback"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    policy_id: Mapped[int] = mapped_column(ForeignKey("policies.id", ondelete="CASCADE"), nullable=False)
    feedback_type: Mapped[str] = mapped_column(String(20), nullable=False)
    comment: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now, nullable=False)


class InsurerSubmission(Base):
    __tablename__ = "insurer_submissions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    submitted_by_user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    company_id: Mapped[int | None] = mapped_column(ForeignKey("companies.id", ondelete="SET NULL"))
    policy_id: Mapped[int | None] = mapped_column(ForeignKey("policies.id", ondelete="SET NULL"))
    policy_data: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False)
    review_notes: Mapped[str | None] = mapped_column(Text)
    reviewed_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    actor_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    action: Mapped[str] = mapped_column(String(100), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(100), nullable=False)
    entity_id: Mapped[str | None] = mapped_column(String(100))
    details: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now, nullable=False)


class FeatureRecord(Base):
    __tablename__ = "feature_records"
    __table_args__ = (Index("ix_feature_records_user_kind", "user_id", "kind"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    kind: Mapped[str] = mapped_column(String(50), nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now, nullable=False)
    data: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)


class MigrationRecord(Base):
    __tablename__ = "migration_records"

    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now, nullable=False)
