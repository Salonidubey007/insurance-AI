"""Small CSV-backed persistence layer for the local InsureAI demo."""
import csv
import json
import os
import tempfile
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


BACKEND_DIR = Path(__file__).resolve().parents[1]
DATA_ROOT = BACKEND_DIR / "data"
DATA_DIR = Path(os.environ.get("INSUREAI_DATA_DIR", DATA_ROOT / "local"))
LOCK = threading.RLock()

USER_FIELDS = [
    "id", "email", "hashed_password", "full_name", "age", "gender",
    "marital_status", "location_tier", "dependents", "spouse_count", "children_count", "parent_dependents",
    "occupation", "annual_income", "monthly_expenses", "monthly_emi", "outstanding_loans",
    "savings", "existing_investments", "existing_life_cover", "existing_health_cover", "existing_motor_cover",
    "existing_corporate_benefits", "industry_type", "annual_turnover", "employee_count",
    "business_assets", "fleet_size", "business_location", "education_years",
    "country", "state", "city", "existing_policies", "medical_conditions", "bmi", "smoker",
    "alcohol_use", "family_history", "diabetes", "hypertension", "asthma",
    "heart_disease", "cancer_history", "kidney_disease", "stroke_history", "risk_appetite",
    "insurance_goals", "user_type", "role", "company_id", "is_active", "created_at",
]
POLICY_FIELDS = [
    "id", "company_id", "policy_name", "provider", "category", "subcategory",
    "premium", "coverage", "claim_settlement_ratio", "network_hospitals",
    "waiting_period_days", "copay_percentage", "room_rent_limit_percentage",
    "restoration_benefit", "no_claim_bonus", "customer_service_score",
    "premium_paying_term_years", "policy_term_years", "maturity_benefit",
    "death_benefit", "tax_benefit", "policy_definition", "target_audience",
    "benefits", "eligibility_criteria", "description", "exclusions",
    "coverage_details", "covered_conditions", "riders", "min_entry_age",
    "max_entry_age", "family_coverage", "is_active", "created_at",
    "exclusions", "coverage_details", "covered_conditions", "riders",
    "min_entry_age", "max_entry_age", "family_coverage",
]
FEEDBACK_FIELDS = [
    "id", "user_id", "policy_id", "feedback_type", "comment", "created_at",
]
COMPANY_FIELDS = [
    "id", "name", "email", "website", "description", "is_active", "created_at",
]
SUBMISSION_FIELDS = [
    "id", "submitted_by_user_id", "company_id", "policy_id", "policy_data",
    "status", "review_notes", "reviewed_by_user_id", "reviewed_at", "created_at",
]
AUDIT_FIELDS = [
    "id", "actor_user_id", "action", "entity_type", "entity_id", "details", "created_at",
]
FEATURE_RECORD_FIELDS = ["id", "user_id", "created_at", "data"]
FEATURE_TABLES = {
    "dna_reports", "recommendation_audits", "fraud_checks", "impact_simulations",
}


def _path(table: str) -> Path:
    if table not in {
        "users", "policies", "feedback", "companies", "submissions", "audit",
        *FEATURE_TABLES,
    }:
        raise ValueError(f"Unknown CSV table: {table}")
    return DATA_DIR / f"{table}.csv"


def _write_rows(table: str, rows: list[dict[str, Any]]) -> None:
    path = _path(table)
    fields = {
        "users": USER_FIELDS,
        "policies": POLICY_FIELDS,
        "feedback": FEEDBACK_FIELDS,
        "companies": COMPANY_FIELDS,
        "submissions": SUBMISSION_FIELDS,
        "audit": AUDIT_FIELDS,
        **{table: FEATURE_RECORD_FIELDS for table in FEATURE_TABLES},
    }[table]
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        mode="w", newline="", encoding="utf-8", dir=DATA_DIR, delete=False,
        suffix=".tmp",
    ) as temporary:
        writer = csv.DictWriter(temporary, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)
        temporary_path = Path(temporary.name)
    temporary_path.replace(path)


def _read_rows(table: str) -> list[dict[str, str]]:
    path = _path(table)
    with LOCK:
        if not path.exists():
            return []
        with path.open(newline="", encoding="utf-8") as file:
            return list(csv.DictReader(file))


def _number(value: str | None, cast: type = float) -> int | float | None:
    if value is None or value == "":
        return None
    return cast(value)


def _boolean(value: str | bool | None, default: bool = False) -> bool:
    if isinstance(value, bool):
        return value
    if value is None or value == "":
        return default
    return value.strip().lower() in {"true", "1", "yes"}


def _optional_boolean(value: str | bool | None) -> bool | None:
    if value is None or value == "":
        return None
    return _boolean(value)


def _policy(row: dict[str, Any]) -> dict[str, Any]:
    result = dict(row)
    result["id"] = _number(result.get("id"), int)
    result["company_id"] = _number(result.get("company_id"), int)   # None if not linked
    result["premium"] = _number(result.get("premium"))
    result["coverage"] = _number(result.get("coverage"))
    result["claim_settlement_ratio"] = _number(result.get("claim_settlement_ratio"))
    result["network_hospitals"] = _number(result.get("network_hospitals"), int)
    result["waiting_period_days"] = _number(result.get("waiting_period_days"), int)
    result["copay_percentage"] = _number(result.get("copay_percentage"))
    result["room_rent_limit_percentage"] = _number(result.get("room_rent_limit_percentage"))
    result["restoration_benefit"] = _optional_boolean(result.get("restoration_benefit"))
    result["no_claim_bonus"] = _optional_boolean(result.get("no_claim_bonus"))
    result["customer_service_score"] = _number(result.get("customer_service_score"))
    result["premium_paying_term_years"] = _number(result.get("premium_paying_term_years"), int)
    result["policy_term_years"] = _number(result.get("policy_term_years"), int)
    result["min_entry_age"] = _number(result.get("min_entry_age"), int)
    result["max_entry_age"] = _number(result.get("max_entry_age"), int)
    result["family_coverage"] = _optional_boolean(result.get("family_coverage"))
    result["is_active"] = _boolean(result.get("is_active"), True)
    result["created_at"] = result.get("created_at") or datetime.now(timezone.utc).isoformat()
    for field in (
        "subcategory", "maturity_benefit", "death_benefit", "tax_benefit",
        "policy_definition", "target_audience", "benefits", "eligibility_criteria",
        "description", "exclusions", "coverage_details", "covered_conditions", "riders",
    ):
        result[field] = result.get(field) or None
    return result


def _company(row: dict[str, Any]) -> dict[str, Any]:
    result = dict(row)
    result["id"] = _number(result.get("id"), int)
    result["is_active"] = _boolean(result.get("is_active"), True)
    result["created_at"] = result.get("created_at") or datetime.now(timezone.utc).isoformat()
    for field in ("name", "email", "website", "description"):
        result[field] = result.get(field) or None
    return result


def _user(row: dict[str, Any]) -> dict[str, Any]:
    result = dict(row)
    result["id"] = _number(result.get("id"), int)
    result["age"] = _number(result.get("age"), int)
    result["dependents"] = _number(result.get("dependents"), int) or 0
    result["spouse_count"] = _number(result.get("spouse_count"), int) or 0
    result["children_count"] = _number(result.get("children_count"), int) or 0
    result["parent_dependents"] = _number(result.get("parent_dependents"), int) or 0
    result["annual_income"]    = _number(result.get("annual_income"))
    result["monthly_expenses"] = _number(result.get("monthly_expenses"))
    result["monthly_emi"]      = _number(result.get("monthly_emi"))
    result["outstanding_loans"]= _number(result.get("outstanding_loans"))
    result["savings"] = _number(result.get("savings"))
    result["existing_investments"] = _number(result.get("existing_investments"))
    result["existing_life_cover"]   = _number(result.get("existing_life_cover"))
    result["existing_health_cover"] = _number(result.get("existing_health_cover"))
    result["annual_turnover"] = _number(result.get("annual_turnover")) or 0.0
    result["employee_count"] = _number(result.get("employee_count"), int) or 0
    result["business_assets"] = _number(result.get("business_assets")) or 0.0
    result["fleet_size"] = _number(result.get("fleet_size"), int) or 0
    result["education_years"] = _number(result.get("education_years"), int)
    result["bmi"] = _number(result.get("bmi"))
    for field in (
        "smoker", "alcohol_use", "family_history", "diabetes", "hypertension",
        "asthma", "heart_disease", "cancer_history", "kidney_disease", "stroke_history",
    ):
        result[field] = _optional_boolean(result.get(field))
    result["location_tier"] = result.get("location_tier") or "Urban"
    result["user_type"] = result.get("user_type") or "Customer"
    result["is_active"] = _boolean(result.get("is_active"), True)
    result["role"] = result.get("role") or "user"
    result["company_id"] = _number(result.get("company_id"), int)
    result["risk_appetite"] = result.get("risk_appetite") or "Medium"
    result["created_at"] = result.get("created_at") or datetime.now(timezone.utc).isoformat()
    for field in (
        "full_name", "gender", "marital_status", "occupation", "country", "state", "city",
        "existing_policies", "existing_motor_cover", "existing_corporate_benefits",
        "medical_conditions", "insurance_goals", "industry_type", "business_location",
    ):
        result[field] = result.get(field) or None
    return result


def initialize_store() -> None:
    """Create the local CSV tables and seed policies from the bundled demo data."""
    with LOCK:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        for table in (
            "users", "feedback", "companies", "submissions", "audit",
            *sorted(FEATURE_TABLES),
        ):
            path = _path(table)
            if not path.exists():
                _write_rows(table, [])

        policy_path = _path("policies")
        if not policy_path.exists():
            source = DATA_ROOT / "demo_policies.csv"
            if not source.exists():
                source = DATA_ROOT / "policies.csv"
            if not source.exists():
                raise FileNotFoundError(f"Policy seed CSV was not found: {source}")
            with source.open(newline="", encoding="utf-8") as file:
                seeded = []
                for source_row in csv.DictReader(file):
                    policy = _policy(source_row)
                    seeded.append({field: policy.get(field, "") for field in POLICY_FIELDS})
            _write_rows("policies", seeded)


def list_policies() -> list[dict[str, Any]]:
    return [_policy(row) for row in _read_rows("policies")]


def get_policy(policy_id: int) -> dict[str, Any] | None:
    return next((row for row in list_policies() if row["id"] == policy_id), None)


def add_policy(policy: dict[str, Any]) -> dict[str, Any]:
    """Admin: add a new policy. Auto-assigns next ID."""
    with LOCK:
        rows = _read_rows("policies")
        next_id = max((int(row["id"]) for row in rows if row.get("id")), default=0) + 1
        record = {
            **{field: "" for field in POLICY_FIELDS},
            **policy,
            "id": next_id,
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        rows.append(record)
        _write_rows("policies", rows)
        return _policy(record)


def add_policies(policies: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Append a validated policy batch in one atomic catalog write."""
    with LOCK:
        rows = _read_rows("policies")
        next_id = max((int(row["id"]) for row in rows if row.get("id")), default=0) + 1
        now = datetime.now(timezone.utc).isoformat()
        records = []
        for offset, policy in enumerate(policies):
            records.append({
                **{field: "" for field in POLICY_FIELDS},
                **policy,
                "id": next_id + offset,
                "is_active": True,
                "created_at": now,
            })
        rows.extend(records)
        _write_rows("policies", rows)
        return [_policy(record) for record in records]


def update_policy(policy_id: int, changes: dict[str, Any]) -> dict[str, Any] | None:
    """Admin: update fields of an existing policy."""
    with LOCK:
        rows = _read_rows("policies")
        for row in rows:
            if int(row["id"]) == policy_id:
                row.update(changes)
                _write_rows("policies", rows)
                return _policy(row)
    return None


def delete_policy(policy_id: int) -> bool:
    """Admin: soft-delete a policy by setting is_active = False."""
    with LOCK:
        rows = _read_rows("policies")
        for row in rows:
            if int(row["id"]) == policy_id:
                row["is_active"] = False   # soft delete — keeps history
                _write_rows("policies", rows)
                return True
    return False


def list_users() -> list[dict[str, Any]]:
    return [_user(row) for row in _read_rows("users")]


def get_user_by_email(email: str) -> dict[str, Any] | None:
    email = email.casefold()
    return next((row for row in list_users() if row["email"].casefold() == email), None)


def get_user_by_id(user_id: int) -> dict[str, Any] | None:
    return next((row for row in list_users() if row["id"] == user_id), None)


def add_user(user: dict[str, Any]) -> dict[str, Any]:
    with LOCK:
        rows = _read_rows("users")
        next_id = max((int(row["id"]) for row in rows if row.get("id")), default=0) + 1
        record = {
            **{field: "" for field in USER_FIELDS},
            **user,
            "id": next_id,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        rows.append(record)
        _write_rows("users", rows)
        return _user(record)


def update_user(user_id: int, changes: dict[str, Any]) -> dict[str, Any] | None:
    with LOCK:
        rows = _read_rows("users")
        for row in rows:
            if int(row["id"]) == user_id:
                row.update(changes)
                _write_rows("users", rows)
                return _user(row)
    return None


# ── Company functions ────────────────────────────────────────────────────────

def list_companies() -> list[dict[str, Any]]:
    return [_company(row) for row in _read_rows("companies")]


def get_company(company_id: int) -> dict[str, Any] | None:
    return next((c for c in list_companies() if c["id"] == company_id), None)


def get_company_by_name(name: str) -> dict[str, Any] | None:
    return next((c for c in list_companies() if (c["name"] or "").casefold() == name.casefold()), None)


def add_company(company: dict[str, Any]) -> dict[str, Any]:
    """Superadmin: register a new insurance company."""
    with LOCK:
        rows = _read_rows("companies")
        next_id = max((int(row["id"]) for row in rows if row.get("id")), default=0) + 1
        record = {
            **{field: "" for field in COMPANY_FIELDS},
            **company,
            "id": next_id,
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        rows.append(record)
        _write_rows("companies", rows)
        return _company(record)


def update_company(company_id: int, changes: dict[str, Any]) -> dict[str, Any] | None:
    """Superadmin: update company details."""
    with LOCK:
        rows = _read_rows("companies")
        for row in rows:
            if int(row["id"]) == company_id:
                row.update({k: v for k, v in changes.items() if v is not None})
                _write_rows("companies", rows)
                return _company(row)
    return None


def list_policies_by_company(company_id: int) -> list[dict[str, Any]]:
    """Return only policies belonging to a specific company."""
    return [p for p in list_policies() if p.get("company_id") == company_id]


def list_feedback(user_id: int) -> list[dict[str, Any]]:
    rows = [row for row in _read_rows("feedback") if int(row["user_id"]) == user_id]
    for row in rows:
        row["id"] = int(row["id"])
        row["user_id"] = int(row["user_id"])
        row["policy_id"] = int(row["policy_id"])
        row["comment"] = row.get("comment") or None
    return sorted(rows, key=lambda row: row["created_at"], reverse=True)


def add_feedback(feedback: dict[str, Any]) -> dict[str, Any]:
    with LOCK:
        rows = _read_rows("feedback")
        record = {
            **{field: "" for field in FEEDBACK_FIELDS},
            **feedback,
            "id": max((int(row["id"]) for row in rows if row.get("id")), default=0) + 1,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        rows.append(record)
        _write_rows("feedback", rows)
        return {
            **record,
            "id": int(record["id"]),
            "user_id": int(record["user_id"]),
            "policy_id": int(record["policy_id"]),
            "comment": record.get("comment") or None,
        }


def _submission(row: dict[str, Any]) -> dict[str, Any]:
    result = dict(row)
    for field in ("id", "submitted_by_user_id", "company_id", "policy_id", "reviewed_by_user_id"):
        result[field] = _number(result.get(field), int)
    result["policy_data"] = json.loads(result.get("policy_data") or "{}")
    result["review_notes"] = result.get("review_notes") or None
    result["reviewed_at"] = result.get("reviewed_at") or None
    return result


def list_insurer_submissions(
    company_id: int | None = None,
    status: str | None = None,
) -> list[dict[str, Any]]:
    submissions = [_submission(row) for row in _read_rows("submissions")]
    if company_id is not None:
        submissions = [item for item in submissions if item["company_id"] == company_id]
    if status is not None:
        submissions = [item for item in submissions if item["status"] == status]
    return sorted(submissions, key=lambda item: item["created_at"], reverse=True)


def get_insurer_submission(submission_id: int) -> dict[str, Any] | None:
    return next(
        (item for item in list_insurer_submissions() if item["id"] == submission_id),
        None,
    )


def add_insurer_submission(
    submitted_by_user_id: int,
    company_id: int,
    policy_data: dict[str, Any],
    policy_id: int | None = None,
) -> dict[str, Any]:
    with LOCK:
        rows = _read_rows("submissions")
        record = {
            "id": max((int(row["id"]) for row in rows if row.get("id")), default=0) + 1,
            "submitted_by_user_id": submitted_by_user_id,
            "company_id": company_id,
            "policy_id": policy_id or "",
            "policy_data": json.dumps(policy_data, ensure_ascii=False),
            "status": "pending",
            "review_notes": "",
            "reviewed_by_user_id": "",
            "reviewed_at": "",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        rows.append(record)
        _write_rows("submissions", rows)
        return _submission(record)


def review_insurer_submission(
    submission_id: int,
    status: str,
    review_notes: str | None,
    reviewer_id: int,
) -> dict[str, Any] | None:
    if status not in {"approved", "rejected"}:
        raise ValueError("Submission review status must be approved or rejected")
    with LOCK:
        submission_rows = _read_rows("submissions")
        submission = next(
            (row for row in submission_rows if int(row.get("id") or 0) == submission_id),
            None,
        )
        if submission is None:
            return None
        if submission.get("status") != "pending":
            raise ValueError("Only pending submissions can be reviewed")

        if status == "approved":
            data = json.loads(submission["policy_data"])
            policy_id = int(submission["policy_id"]) if submission.get("policy_id") else None
            data["company_id"] = int(submission["company_id"])
            if policy_id is not None:
                updated = update_policy(policy_id, data)
                if updated is None:
                    raise ValueError("The submitted policy no longer exists")
            else:
                added = add_policy(data)
                policy_id = int(added["id"])
            submission["policy_id"] = policy_id

        submission["status"] = status
        submission["review_notes"] = review_notes or ""
        submission["reviewed_by_user_id"] = reviewer_id
        submission["reviewed_at"] = datetime.now(timezone.utc).isoformat()
        _write_rows("submissions", submission_rows)
        return _submission(submission)


def add_audit_log(
    actor_user_id: int | None,
    action: str,
    entity_type: str,
    entity_id: str | int | None,
    details: dict[str, Any] | None = None,
) -> dict[str, Any]:
    with LOCK:
        rows = _read_rows("audit")
        record = {
            "id": max((int(row["id"]) for row in rows if row.get("id")), default=0) + 1,
            "actor_user_id": actor_user_id or "",
            "action": action,
            "entity_type": entity_type,
            "entity_id": str(entity_id) if entity_id is not None else "",
            "details": json.dumps(details or {}, ensure_ascii=False),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        rows.append(record)
        _write_rows("audit", rows)
        return record


def _add_feature_record(
    table: str,
    user_id: int,
    data: dict[str, Any],
) -> dict[str, Any]:
    if table not in FEATURE_TABLES:
        raise ValueError(f"Unknown feature table: {table}")
    with LOCK:
        rows = _read_rows(table)
        record = {
            "id": max((int(row["id"]) for row in rows if row.get("id")), default=0) + 1,
            "user_id": user_id,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "data": json.dumps(data, ensure_ascii=False),
        }
        rows.append(record)
        _write_rows(table, rows)
        return {
            "id": record["id"],
            "user_id": user_id,
            "created_at": record["created_at"],
            **data,
        }


def _list_feature_records(table: str, user_id: int) -> list[dict[str, Any]]:
    if table not in FEATURE_TABLES:
        raise ValueError(f"Unknown feature table: {table}")
    records = []
    for row in _read_rows(table):
        if int(row.get("user_id") or 0) != user_id:
            continue
        records.append({
            "id": int(row["id"]),
            "user_id": user_id,
            "created_at": row["created_at"],
            **json.loads(row.get("data") or "{}"),
        })
    return sorted(records, key=lambda row: row["created_at"], reverse=True)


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
