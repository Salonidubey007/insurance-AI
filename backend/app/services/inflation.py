from app.config import get_settings


class InflationService:
    """Projects user-entered costs using configurable annual compound rates."""

    def __init__(
        self,
        living_rate: float | None = None,
        education_rate: float | None = None,
        medical_rate: float | None = None,
    ) -> None:
        settings = get_settings()
        self.living_rate = settings.LIVING_INFLATION_RATE if living_rate is None else living_rate
        self.education_rate = settings.EDUCATION_INFLATION_RATE if education_rate is None else education_rate
        self.medical_rate = settings.MEDICAL_INFLATION_RATE if medical_rate is None else medical_rate
        for rate in (self.living_rate, self.education_rate, self.medical_rate):
            if not 0 <= rate <= 1:
                raise ValueError("Inflation rates must be between 0 and 1.")

    @staticmethod
    def _project(present_value: float, years: int, rate: float) -> float:
        if present_value < 0 or years < 0:
            raise ValueError("Present value and years must be non-negative.")
        return present_value * (1 + rate) ** years

    def project_living_expense(self, present_value: float, years: int) -> float:
        return self._project(present_value, years, self.living_rate)

    def project_education_cost(self, present_value: float, years: int) -> float:
        return self._project(present_value, years, self.education_rate)

    def project_medical_cost(self, present_value: float, years: int) -> float:
        return self._project(present_value, years, self.medical_rate)

    def assumptions(self) -> dict[str, float]:
        return {
            "living_inflation_rate": self.living_rate,
            "education_inflation_rate": self.education_rate,
            "medical_inflation_rate": self.medical_rate,
        }
