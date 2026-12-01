class DependencyScoreService:
    """Maps household dependents to a normalized family-reliance score."""

    @staticmethod
    def total_dependents(profile: dict) -> int:
        household_counts = (
            int(profile.get("spouse_count") or 0)
            + int(profile.get("children_count") or 0)
            + int(profile.get("parent_dependents") or 0)
        )
        return household_counts or int(profile.get("dependents") or 0)

    @classmethod
    def score(cls, profile: dict) -> dict[str, int | float]:
        count = cls.total_dependents(profile)
        return {
            "total_dependents": count,
            "dependency_score": round(min(1.0, 0.20 + 0.20 * count), 4),
        }
