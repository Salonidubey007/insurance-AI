import json
from typing import Any, List

def generate_cache_key(prefix: str, **kwargs) -> str:
    parts = [prefix] + [f"{k}:{v}" for k, v in sorted(kwargs.items())]
    return ":".join(parts)

def parse_json_field(value: str) -> List[Any]:
    if not value:
        return []
    try:
        result = json.loads(value)
        return result if isinstance(result, list) else [result]
    except (json.JSONDecodeError, TypeError):
        return [item.strip() for item in value.split(",") if item.strip()]

def calculate_affordability(income: float, premium: float) -> float:
    if income <= 0:
        return 0.0
    return round((premium / income) * 100, 2)

def format_currency(amount: float) -> str:
    if amount >= 10000000:
        return f"₹{amount / 10000000:.2f} Cr"
    elif amount >= 100000:
        return f"₹{amount / 100000:.2f} L"
    elif amount >= 1000:
        return f"₹{amount / 1000:.2f} K"
    return f"₹{amount:.2f}"
