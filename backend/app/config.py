from functools import lru_cache
from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings


PROJECT_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    APP_NAME: str = "InsureAI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    SECRET_KEY: str = "local-demo-key-change-before-sharing"
    ALGORITHM: str = "HS256"
    DATABASE_URL: str | None = None
    INSUREAI_DATA_DIR: str | None = None
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    EMAIL_OTP_REQUIRED: bool = False
    SMTP_HOST: str = ""
    SMTP_PORT: int = Field(default=587, ge=1, le=65535)
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""
    SMTP_USE_STARTTLS: bool = True
    EMAIL_OTP_TTL_SECONDS: int = Field(default=300, gt=0)
    EMAIL_OTP_RESEND_INTERVAL_SECONDS: int = Field(default=60, ge=0)
    EMAIL_OTP_MAX_REQUESTS_PER_HOUR: int = Field(default=5, gt=0)
    EMAIL_OTP_MAX_ATTEMPTS: int = Field(default=5, gt=0)
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    AZURE_OPENAI_ENDPOINT: str = ""
    AZURE_OPENAI_API_KEY: str = ""
    AZURE_OPENAI_DEPLOYMENT: str = "insurance-copilot"
    LIVING_INFLATION_RATE: float = 0.06
    EDUCATION_INFLATION_RATE: float = 0.08
    MEDICAL_INFLATION_RATE: float = 0.10
    RETIREMENT_AGE: int = 60
    DEFAULT_EDUCATION_YEARS: int = 15
    LOCATION_MULTIPLIER_METRO: float = 1.30
    LOCATION_MULTIPLIER_URBAN: float = 1.00
    LOCATION_MULTIPLIER_SEMI_URBAN: float = 0.80
    LOCATION_MULTIPLIER_RURAL: float = 0.60
    EDUCATION_COST_METRO: float = 3_500_000.0
    EDUCATION_COST_URBAN: float = 2_000_000.0
    EDUCATION_COST_SEMI_URBAN: float = 1_200_000.0
    EDUCATION_COST_RURAL: float = 750_000.0

    model_config = {"env_file": PROJECT_ROOT / ".env", "extra": "ignore"}


@lru_cache()
def get_settings() -> Settings:
    return Settings()
