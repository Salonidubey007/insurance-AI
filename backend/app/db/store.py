"""SQLAlchemy-backed persistence operations used by the API."""
import csv
import json
import logging
import threading
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Any

from sqlalchemy import Boolean, DateTime, Integer, JSON, Numeric, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy.sql import sqltypes

from app.config import get_settings
from app.db.database import Base, get_engine
from app.db.models import (
    AuditLog,
    Company,
    FeatureRecord,
    Feedback,
    InsurerSubmission,
    MigrationRecord,
    Policy,
    User,
)
from app.db.session import session_scope


logger = logging.getLogger("insureai.database")
BACKEND_DIR = Path(__file__).resolve().parents[2]
DATA_ROOT = BACKEND_DIR / "data"
FEATURE_TABLES = {
    "dna_reports",
    "recommendation_audits",
    "fraud_checks",
    "impact_simulations",
}
FEATURE_KINDS = {
    "dna_reports": "dna_reports",
    "recommendation_audits": "recommendation_audits",
    "fraud_checks": "fraud_checks",
    "impact_simulations": "impact_simulations",
}
LEGACY_MIGRATION_KEY = "legacy-csv-import-v1"
LOCK = threading.RLock()

LEGACY_TABLES: tuple[tuple[str, type], ...] = (
    ("companies", Company),
    ("users", User),
    ("policies", Policy),
    ("feedback", Feedback),
    ("submissions", InsurerSubmission),
    ("audit", AuditLog),
)


class DuplicateUserError(ValueError):
    """Raised when a new user email conflicts with an existing user."""


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _isoformat(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat()


def _serialize(value: Any) -> Any:
    if isinstance(value, datetime):
        return _isoformat(value)
    if isinstance(value, Decimal):
        return float(value)
    return value


def _record(instance: Any) -> dict[str, Any]:
    result = {
        column.key: _serialize(getattr(instance, column.key))
        for column in instance.__table__.columns
    }
    if isinstance(instance, User):
        for field in ("dependents", "spouse_count", "children_count", "parent_dependents"):
            result[field] = result[field] or 0
        for field in ("annual_turnover", "business_assets"):
            result[field] = result[field] or 0.0
        for field in ("employee_count", "fleet_size"):
            result[field] = result[field] or 0
    return result


def _model_fields(model: type) -> set[str]:
    return {column.key for column in model.__table__.columns}


def _normalize_changes(model: type, values: dict[str, Any]) -> dict[str, Any]:
    fields = _model_fields(model) - {"id", "created_at"}
    normalized = {key: value for key, value in values.items() if key in fields}
    for key, value in tuple(normalized.items()):
        column = model.__table__.columns[key]
        if value == "" and (
            isinstance(column.type, (Integer, Numeric, Boolean, DateTime, JSON))
            or column.nullable
        ):
            normalized[key] = None
    return normalized


def _count(session: Session, model: type) -> int:
    return session.scalar(select(func.count()).select_from(model)) or 0


def _parse_datetime(value: str) -> datetime:
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def _parse_csv_value(column_type: sqltypes.TypeEngine[Any], value: str) -> Any:
    if value == "":
        return None
    if isinstance(column_type, Boolean):
        lowered = value.strip().casefold()
        if lowered in {"true", "1", "yes"}:
            return True
        if lowered in {"false", "0", "no"}:
            return False
        raise ValueError(f"Invalid boolean value in legacy CSV: {value!r}")
    if isinstance(column_type, Integer):
        return int(value)
    if isinstance(column_type, Numeric):
        return Decimal(value)
    if isinstance(column_type, DateTime):
        return _parse_datetime(value)
    if isinstance(column_type, JSON):
        return json.loads(value)
    return value


def _legacy_record(model: type, row: dict[str, str]) -> dict[str, Any]:
    columns = model.__table__.columns
    record = {
        key: _parse_csv_value(columns[key].type, value)
        for key, value in row.items()
        if key in columns and value is not None
    }
    for key, value in tuple(record.items()):
        column = columns[key]
        if value is None and not column.nullable and column.default is not None:
            del record[key]
    if model is User and record.get("email"):
        record["email"] = record["email"].casefold()
    if model is FeatureRecord and record.get("data") is None:
        record["data"] = {}
    return record


def _read_legacy_csv(path: Path, model: type) -> list[dict[str, Any]]:
    with path.open(newline="", encoding="utf-8-sig") as file:
        return [_legacy_record(model, row) for row in csv.DictReader(file)]


def _insert_imported(session: Session, model: type, records: list[dict[str, Any]]) -> int:
    if not records:
        return 0
    imported = [model(**record) for record in records]
    if session.get_bind().dialect.name == "mssql":
        from sqlalchemy import text

        table_name = model.__table__.name
        session.execute(text(f"SET IDENTITY_INSERT {table_name} ON"))
        try:
            session.add_all(imported)
            session.flush()
        finally:
            session.execute(text(f"SET IDENTITY_INSERT {table_name} OFF"))
    else:
        session.add_all(imported)
        session.flush()
    return len(imported)


def _import_feature_records(
    session: Session,
    path: Path,
    kind: str,
) -> int:
    if not path.is_file():
        return 0
    existing = session.scalar(
        select(func.count()).select_from(FeatureRecord).where(FeatureRecord.kind == kind)
    ) or 0
    if existing:
        return 0
    records = []
    with path.open(newline="", encoding="utf-8-sig") as file:
        for row in csv.DictReader(file):
            record = _legacy_record(FeatureRecord, row)
            record["kind"] = kind
            records.append(record)
    return _insert_imported(session, FeatureRecord, records)


def _seed_demo_policies(session: Session) -> None:
    source = DATA_ROOT / "demo_policies.csv"
    if not source.is_file():
        source = DATA_ROOT / "policies.csv"
    if not source.is_file():
        raise FileNotFoundError(f"Policy seed CSV was not found: {source}")
    inserted = _insert_imported(session, Policy, _read_legacy_csv(source, Policy))
    if not inserted:
        raise ValueError(f"Policy seed CSV contains no policies: {source}")


def initialize_store(legacy_data_dir: str | Path | None = None) -> None:
    """Create the schema, import legacy CSV rows once, and seed a policy catalogue."""
    Base.metadata.create_all(bind=get_engine())
    configured_legacy_dir = get_settings().INSUREAI_DATA_DIR
    legacy_dir = Path(legacy_data_dir) if legacy_data_dir is not None else (
        Path(configured_legacy_dir)
        if configured_legacy_dir
        else DATA_ROOT / "local"
    )
    legacy_files_present = any(
        (legacy_dir / f"{table}.csv").is_file()
        for table, _ in LEGACY_TABLES
    ) or any((legacy_dir / f"{kind}.csv").is_file() for kind in FEATURE_KINDS)

    with session_scope() as session:
        if session.get(MigrationRecord, LEGACY_MIGRATION_KEY) is not None:
            return

        for table, model in LEGACY_TABLES:
            path = legacy_dir / f"{table}.csv"
            if path.is_file() and _count(session, model) == 0:
                imported = _insert_imported(session, model, _read_legacy_csv(path, model))
                if imported:
                    logger.info("Imported %d rows from legacy %s CSV", imported, table)

        for table, kind in FEATURE_KINDS.items():
            imported = _import_feature_records(
                session, legacy_dir / f"{table}.csv", kind,
            )
            if imported:
                logger.info("Imported %d legacy %s records", imported, table)

        if _count(session, Policy) == 0:
            _seed_demo_policies(session)

        if legacy_files_present:
            session.add(MigrationRecord(key=LEGACY_MIGRATION_KEY))


def list_policies(company_id: int | None = None) -> list[dict[str, Any]]:
    with session_scope() as session:
        query = select(Policy).order_by(Policy.id)
        if company_id is not None:
            query = query.where(Policy.company_id == company_id)
        return [_record(item) for item in session.scalars(query)]


def get_policy(policy_id: int) -> dict[str, Any] | None:
    with session_scope() as session:
        policy = session.get(Policy, policy_id)
        return _record(policy) if policy is not None else None


def _add_policy(session: Session, values: dict[str, Any]) -> Policy:
    data = _normalize_changes(Policy, values)
    data["is_active"] = True
    policy = Policy(created_at=_utc_now(), **data)
    session.add(policy)
    session.flush()
    return policy


def add_policy(policy: dict[str, Any]) -> dict[str, Any]:
    with session_scope() as session:
        return _record(_add_policy(session, policy))


def add_policies(policies: list[dict[str, Any]]) -> list[dict[str, Any]]:
    with session_scope() as session:
        now = _utc_now()
        records = []
        for values in policies:
            data = _normalize_changes(Policy, values)
            data["is_active"] = True
            records.append(Policy(created_at=now, **data))
        session.add_all(records)
        session.flush()
        return [_record(item) for item in records]


def _update_policy(
    session: Session,
    policy_id: int,
    changes: dict[str, Any],
) -> Policy | None:
    policy = session.get(Policy, policy_id)
    if policy is None:
        return None
    for key, value in _normalize_changes(Policy, changes).items():
        setattr(policy, key, value)
    session.flush()
    return policy


def update_policy(policy_id: int, changes: dict[str, Any]) -> dict[str, Any] | None:
    with session_scope() as session:
        policy = _update_policy(session, policy_id, changes)
        return _record(policy) if policy is not None else None


def delete_policy(policy_id: int) -> bool:
    with session_scope() as session:
        policy = session.get(Policy, policy_id)
        if policy is None:
            return False
        policy.is_active = False
        return True


def list_users() -> list[dict[str, Any]]:
    with session_scope() as session:
        return [_record(item) for item in session.scalars(select(User).order_by(User.id))]


def get_user_by_email(email: str) -> dict[str, Any] | None:
    normalized_email = email.casefold()
    with session_scope() as session:
        user = session.scalar(select(User).where(User.email == normalized_email))
        return _record(user) if user is not None else None


def get_user_by_id(user_id: int) -> dict[str, Any] | None:
    with session_scope() as session:
        user = session.get(User, user_id)
        return _record(user) if user is not None else None


def add_user(user: dict[str, Any]) -> dict[str, Any]:
    data = _normalize_changes(User, user)
    data["email"] = str(data["email"]).casefold()
    data["created_at"] = _utc_now()
    with session_scope() as session:
        record = User(**data)
        session.add(record)
        try:
            session.flush()
        except IntegrityError:
            session.rollback()
            if session.scalar(select(User.id).where(User.email == data["email"])) is not None:
                raise DuplicateUserError("Email already registered")
            raise
        return _record(record)


def update_user(user_id: int, changes: dict[str, Any]) -> dict[str, Any] | None:
    with session_scope() as session:
        user = session.get(User, user_id)
        if user is None:
            return None
        normalized = _normalize_changes(User, changes)
        if normalized.get("email"):
            normalized["email"] = normalized["email"].casefold()
        for key, value in normalized.items():
            setattr(user, key, value)
        session.flush()
        return _record(user)


def list_companies() -> list[dict[str, Any]]:
    with session_scope() as session:
        return [_record(item) for item in session.scalars(select(Company).order_by(Company.id))]


def get_company(company_id: int) -> dict[str, Any] | None:
    with session_scope() as session:
        company = session.get(Company, company_id)
        return _record(company) if company is not None else None


def get_company_by_name(name: str) -> dict[str, Any] | None:
    normalized_name = name.casefold()
    return next(
        (item for item in list_companies() if item["name"].casefold() == normalized_name),
        None,
    )


def add_company(company: dict[str, Any]) -> dict[str, Any]:
    data = _normalize_changes(Company, company)
    data["is_active"] = True
    with session_scope() as session:
        record = Company(created_at=_utc_now(), **data)
        session.add(record)
        session.flush()
        return _record(record)


def update_company(company_id: int, changes: dict[str, Any]) -> dict[str, Any] | None:
    with session_scope() as session:
        company = session.get(Company, company_id)
        if company is None:
            return None
        for key, value in _normalize_changes(Company, changes).items():
            if value is not None:
                setattr(company, key, value)
        session.flush()
        return _record(company)


def list_policies_by_company(company_id: int) -> list[dict[str, Any]]:
    return list_policies(company_id=company_id)


def list_feedback(user_id: int) -> list[dict[str, Any]]:
    with session_scope() as session:
        query = (
            select(Feedback)
            .where(Feedback.user_id == user_id)
            .order_by(Feedback.created_at.desc(), Feedback.id.desc())
        )
        return [_record(item) for item in session.scalars(query)]


def add_feedback(feedback: dict[str, Any]) -> dict[str, Any]:
    data = _normalize_changes(Feedback, feedback)
    with session_scope() as session:
        record = Feedback(created_at=_utc_now(), **data)
        session.add(record)
        session.flush()
        return _record(record)


def list_insurer_submissions(
    company_id: int | None = None,
    status: str | None = None,
) -> list[dict[str, Any]]:
    with session_scope() as session:
        query = select(InsurerSubmission).order_by(
            InsurerSubmission.created_at.desc(),
            InsurerSubmission.id.desc(),
        )
        if company_id is not None:
            query = query.where(InsurerSubmission.company_id == company_id)
        if status is not None:
            query = query.where(InsurerSubmission.status == status)
        return [_record(item) for item in session.scalars(query)]


def get_insurer_submission(submission_id: int) -> dict[str, Any] | None:
    with session_scope() as session:
        submission = session.get(InsurerSubmission, submission_id)
        return _record(submission) if submission is not None else None


def add_insurer_submission(
    submitted_by_user_id: int,
    company_id: int,
    policy_data: dict[str, Any],
    policy_id: int | None = None,
) -> dict[str, Any]:
    with session_scope() as session:
        record = InsurerSubmission(
            submitted_by_user_id=submitted_by_user_id,
            company_id=company_id,
            policy_id=policy_id,
            policy_data=policy_data,
            status="pending",
            created_at=_utc_now(),
        )
        session.add(record)
        session.flush()
        return _record(record)


def review_insurer_submission(
    submission_id: int,
    status: str,
    review_notes: str | None,
    reviewer_id: int,
) -> dict[str, Any] | None:
    if status not in {"approved", "rejected"}:
        raise ValueError("Submission review status must be approved or rejected")

    with session_scope() as session:
        submission = session.get(InsurerSubmission, submission_id)
        if submission is None:
            return None
        if submission.status != "pending":
            raise ValueError("Only pending submissions can be reviewed")

        if status == "approved":
            policy_data = dict(submission.policy_data)
            policy_data["company_id"] = submission.company_id
            if submission.policy_id is None:
                policy = _add_policy(session, policy_data)
                submission.policy_id = policy.id
            elif _update_policy(session, submission.policy_id, policy_data) is None:
                raise ValueError("The submitted policy no longer exists")

        submission.status = status
        submission.review_notes = review_notes
        submission.reviewed_by_user_id = reviewer_id
        submission.reviewed_at = _utc_now()
        session.flush()
        return _record(submission)


def add_audit_log(
    actor_user_id: int | None,
    action: str,
    entity_type: str,
    entity_id: str | int | None,
    details: dict[str, Any] | None = None,
) -> dict[str, Any]:
    with session_scope() as session:
        record = AuditLog(
            actor_user_id=actor_user_id,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id is not None else None,
            details=details or {},
            created_at=_utc_now(),
        )
        session.add(record)
        session.flush()
        return _record(record)


def _add_feature_record(table: str, user_id: int, data: dict[str, Any]) -> dict[str, Any]:
    if table not in FEATURE_TABLES:
        raise ValueError(f"Unknown feature table: {table}")
    with session_scope() as session:
        record = FeatureRecord(
            kind=table,
            user_id=user_id,
            created_at=_utc_now(),
            data=data,
        )
        session.add(record)
        session.flush()
        return {
            "id": record.id,
            "user_id": user_id,
            "created_at": _isoformat(record.created_at),
            **data,
        }


def _list_feature_records(table: str, user_id: int) -> list[dict[str, Any]]:
    if table not in FEATURE_TABLES:
        raise ValueError(f"Unknown feature table: {table}")
    with session_scope() as session:
        query = (
            select(FeatureRecord)
            .where(FeatureRecord.kind == table, FeatureRecord.user_id == user_id)
            .order_by(FeatureRecord.created_at.desc(), FeatureRecord.id.desc())
        )
        return [
            {
                "id": record.id,
                "user_id": user_id,
                "created_at": _isoformat(record.created_at),
                **record.data,
            }
            for record in session.scalars(query)
        ]


def add_dna_report(user_id: int, metadata: dict[str, Any]) -> dict[str, Any]:
    return _add_feature_record("dna_reports", user_id, metadata)


def list_dna_reports(user_id: int) -> list[dict[str, Any]]:
    return _list_feature_records("dna_reports", user_id)


def add_recommendation_audit(user_id: int, record: dict[str, Any]) -> dict[str, Any]:
    return _add_feature_record("recommendation_audits", user_id, record)


def list_recommendation_audits(user_id: int) -> list[dict[str, Any]]:
    return _list_feature_records("recommendation_audits", user_id)


def add_fraud_check(user_id: int, record: dict[str, Any]) -> dict[str, Any]:
    return _add_feature_record("fraud_checks", user_id, record)


def list_fraud_checks(user_id: int) -> list[dict[str, Any]]:
    return _list_feature_records("fraud_checks", user_id)


def add_impact_simulation(user_id: int, record: dict[str, Any]) -> dict[str, Any]:
    return _add_feature_record("impact_simulations", user_id, record)


def list_impact_simulations(user_id: int) -> list[dict[str, Any]]:
    return _list_feature_records("impact_simulations", user_id)


__all__ = [
    "DATA_ROOT",
    "FEATURE_TABLES",
    "LOCK",
    "DuplicateUserError",
    "initialize_store",
    "list_policies",
    "get_policy",
    "add_policy",
    "add_policies",
    "update_policy",
    "delete_policy",
    "list_users",
    "get_user_by_email",
    "get_user_by_id",
    "add_user",
    "update_user",
    "list_companies",
    "get_company",
    "get_company_by_name",
    "add_company",
    "update_company",
    "list_policies_by_company",
    "list_feedback",
    "add_feedback",
    "list_insurer_submissions",
    "get_insurer_submission",
    "add_insurer_submission",
    "review_insurer_submission",
    "add_audit_log",
    "add_dna_report",
    "list_dna_reports",
    "add_recommendation_audit",
    "list_recommendation_audits",
    "add_fraud_check",
    "list_fraud_checks",
    "add_impact_simulation",
    "list_impact_simulations",
]
