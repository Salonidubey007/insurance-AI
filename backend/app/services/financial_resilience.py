from typing import Any


class FinancialResilienceService:
    """Scores cash-flow resilience using only profile information that is present."""

    _weights = {
        "debt": 0.30,
        "expenses": 0.25,
        "surplus": 0.25,
        "savings": 0.20,
    }

    @classmethod
    def assess(cls, profile: dict[str, Any]) -> dict[str, Any]:
        income = float(profile.get("annual_income") or 0.0)
        monthly_expenses_value = profile.get("monthly_expenses")
        monthly_emi_value = profile.get("monthly_emi")
        outstanding_loans_value = profile.get("outstanding_loans")
        outstanding_loans = float(outstanding_loans_value or 0.0)
        savings_value = profile.get("savings")

        monthly_emi = float(monthly_emi_value or 0.0)
        debt_data_available = (
            monthly_emi_value is not None or outstanding_loans_value is not None
        )
        estimated_emi = False
        if monthly_emi <= 0 and outstanding_loans > 0:
            monthly_emi = outstanding_loans / 60.0
            estimated_emi = True

        components: dict[str, float] = {}
        debt_ratio = expense_ratio = surplus_ratio = savings_months = None

        if income > 0 and debt_data_available:
            debt_ratio = (monthly_emi * 12.0) / income
            components["debt"] = max(0.0, min(1.0, 1.0 - debt_ratio / 0.50))

        if income > 0 and monthly_expenses_value is not None:
            annual_expenses = float(monthly_expenses_value or 0.0) * 12.0
            expense_ratio = annual_expenses / income
            components["expenses"] = max(0.0, min(1.0, 1.0 - expense_ratio))
            if debt_data_available:
                surplus_ratio = max(0.0, income - annual_expenses - monthly_emi * 12.0) / income
                components["surplus"] = max(0.0, min(1.0, surplus_ratio / 0.40))

        if savings_value is not None and monthly_expenses_value is not None:
            monthly_expenses = float(monthly_expenses_value or 0.0)
            savings = float(savings_value or 0.0)
            savings_months = savings / monthly_expenses if monthly_expenses > 0 else (
                6.0 if savings > 0 else 0.0
            )
            components["savings"] = max(0.0, min(1.0, savings_months / 6.0))

        available_weight = sum(cls._weights[name] for name in components)
        score = (
            sum(cls._weights[name] * value for name, value in components.items()) / available_weight
            if available_weight
            else 0.0
        )
        return {
            "score": round(max(0.0, min(1.0, score)), 4) if available_weight else None,
            "debt_to_income_ratio": round(debt_ratio, 4) if debt_ratio is not None else None,
            "expense_ratio": round(expense_ratio, 4) if expense_ratio is not None else None,
            "surplus_ratio": round(surplus_ratio, 4) if surplus_ratio is not None else None,
            "savings_months": round(savings_months, 2) if savings_months is not None else None,
            "breakdown": components,
            "data_availability_score": round(available_weight, 4),
            "monthly_emi_estimated": estimated_emi,
        }
