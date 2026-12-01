from typing import Any


class ProviderQualityService:
    """Calculates provider quality from declared policy data, without inventing unknown values."""

    _weights = {
        "csr_score": 0.40,
        "network_score": 0.15,
        "waiting_period_score": 0.10,
        "room_rent_score": 0.10,
        "restoration_score": 0.10,
        "ncb_score": 0.05,
        "service_score": 0.10,
    }

    @staticmethod
    def _number(value: Any) -> float | None:
        if value is None or value == "":
            return None
        return float(value)

    @classmethod
    def assess(cls, policy: dict[str, Any]) -> dict[str, Any]:
        raw: dict[str, float | None] = {
            "csr_score": None,
            "network_score": None,
            "waiting_period_score": None,
            "room_rent_score": None,
            "restoration_score": None,
            "ncb_score": None,
            "service_score": None,
        }

        csr = cls._number(policy.get("claim_settlement_ratio"))
        if csr is not None:
            raw["csr_score"] = max(0.0, min(1.0, csr / 100.0))

        network = cls._number(policy.get("network_hospitals"))
        if network is not None:
            raw["network_score"] = max(0.0, min(1.0, network / 5000.0))

        waiting_days = cls._number(policy.get("waiting_period_days"))
        if waiting_days is not None:
            raw["waiting_period_score"] = max(0.0, min(1.0, 1.0 - waiting_days / 365.0))

        room_limit = cls._number(policy.get("room_rent_limit_percentage"))
        copay = cls._number(policy.get("copay_percentage"))
        room_parts = []
        if room_limit is not None:
            room_parts.append(max(0.0, min(1.0, room_limit / 100.0)))
        if copay is not None:
            raw["copay_score"] = max(0.0, min(1.0, 1.0 - copay / 100.0))
            room_parts.append(raw["copay_score"])
        else:
            raw["copay_score"] = None
        if room_parts:
            raw["room_rent_score"] = sum(room_parts) / len(room_parts)

        restoration = policy.get("restoration_benefit")
        if restoration is not None:
            raw["restoration_score"] = float(bool(restoration))

        ncb = policy.get("no_claim_bonus")
        if ncb is not None:
            raw["ncb_score"] = float(bool(ncb))

        service = cls._number(policy.get("customer_service_score"))
        if service is not None:
            # Provider service ratings are entered on a 1–5 scale.
            raw["service_score"] = max(0.0, min(1.0, service / 5.0))

        available_weight = sum(
            cls._weights[key] for key, value in raw.items()
            if key in cls._weights and value is not None
        )
        score = (
            sum(cls._weights[key] * value for key, value in raw.items()
                if key in cls._weights and value is not None) / available_weight
            if available_weight
            else 0.0
        )
        return {
            "provider_quality_score": (
                round(max(0.0, min(1.0, score)), 4) if available_weight else None
            ),
            "provider_quality_breakdown": {
                **raw,
                "data_availability_score": round(available_weight, 4),
            },
        }
