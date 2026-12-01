"""Stable keys for localized fraud-prevention guidance."""


class FraudEducationService:
    @staticmethod
    def guidance() -> list[str]:
        return [
            "never_share_otp",
            "pay_only_official_channels",
            "pause_and_verify",
            "verify_claim_with_insurer",
            "verify_agent_identity",
            "keep_policy_documents",
        ]
