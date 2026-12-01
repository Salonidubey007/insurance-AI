"""
One-time migration: add missing columns to users.csv preserving all existing data.
Run from the backend/ directory: python data/migrate_users_csv.py
"""
import csv
import shutil
from pathlib import Path
from datetime import datetime, timezone

USER_FIELDS = [
    "id", "email", "hashed_password", "full_name", "age", "gender",
    "marital_status", "location_tier", "dependents", "spouse_count", "children_count", "parent_dependents",
    "occupation", "annual_income", "monthly_expenses", "monthly_emi", "outstanding_loans",
    "existing_investments", "existing_life_cover", "existing_health_cover", "existing_motor_cover",
    "existing_corporate_benefits", "city", "medical_conditions", "risk_appetite",
    "insurance_goals", "user_type", "role", "company_id", "is_active", "created_at",
]

DEFAULTS = {
    "location_tier": "Urban",
    "spouse_count": "0",
    "children_count": "0",
    "parent_dependents": "0",
    "monthly_emi": "",
    "existing_investments": "",
    "existing_life_cover": "",
    "existing_health_cover": "",
    "existing_motor_cover": "",
    "existing_corporate_benefits": "",
    "user_type": "Customer",
    "company_id": "",
}

data_dir = Path(__file__).parent / "local"
csv_path = data_dir / "users.csv"
backup_path = data_dir / "users_backup.csv"

if not csv_path.exists():
    print("users.csv not found — nothing to migrate.")
    exit(0)

# Backup original
shutil.copy2(csv_path, backup_path)
print(f"Backed up to {backup_path}")

# Read existing rows
with csv_path.open(newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

print(f"Read {len(rows)} existing users.")

# Write with full USER_FIELDS header, filling missing columns with defaults
with csv_path.open("w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=USER_FIELDS, extrasaction="ignore")
    writer.writeheader()
    for row in rows:
        # Apply defaults for any missing columns
        for col, default in DEFAULTS.items():
            if col not in row or row[col] is None or row[col] == "":
                row[col] = default
        # Write with only USER_FIELDS (extrasaction=ignore drops unknown cols)
        writer.writerow(row)

print(f"Migration complete! users.csv now has {len(USER_FIELDS)} columns.")
print("Columns:", ", ".join(USER_FIELDS))
