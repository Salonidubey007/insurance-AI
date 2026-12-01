"""Short-lived email OTP challenges for optional second-factor login."""

import asyncio
import hashlib
import hmac
import logging
import secrets
import smtplib
import threading
import time
from dataclasses import dataclass
from email.message import EmailMessage

from app.config import get_settings


logger = logging.getLogger(__name__)
_LOCK = threading.Lock()


@dataclass
class _Challenge:
    digest: str
    expires_at: float
    attempts: int = 0


_CHALLENGES: dict[str, _Challenge] = {}
_REQUEST_TIMES: dict[str, list[float]] = {}


class OtpRateLimitError(Exception):
    """Raised when an email address requests codes too frequently."""


class OtpDeliveryError(Exception):
    """Raised when the configured SMTP server cannot deliver a code."""


class EmailOtpService:
    @staticmethod
    def is_configured() -> bool:
        settings = get_settings()
        has_complete_smtp_credentials = bool(settings.SMTP_USERNAME) == bool(
            settings.SMTP_PASSWORD
        )
        return bool(
            settings.SMTP_HOST
            and settings.SMTP_FROM
            and has_complete_smtp_credentials
        )

    @classmethod
    async def send_login_code(cls, email: str) -> None:
        settings = get_settings()
        if not cls.is_configured():
            raise OtpDeliveryError("Email OTP is not configured.")

        normalized_email = email.casefold()
        now = time.monotonic()
        with _LOCK:
            recent = [
                sent_at for sent_at in _REQUEST_TIMES.get(normalized_email, [])
                if now - sent_at < 3600
            ]
            if recent and now - recent[-1] < settings.EMAIL_OTP_RESEND_INTERVAL_SECONDS:
                _REQUEST_TIMES[normalized_email] = recent
                raise OtpRateLimitError("Please wait before requesting another code.")
            if len(recent) >= settings.EMAIL_OTP_MAX_REQUESTS_PER_HOUR:
                _REQUEST_TIMES[normalized_email] = recent
                raise OtpRateLimitError("Too many code requests. Try again later.")

            code = f"{secrets.randbelow(1_000_000):06d}"
            digest = cls._digest(normalized_email, code)
            _CHALLENGES[normalized_email] = _Challenge(
                digest=digest,
                expires_at=now + settings.EMAIL_OTP_TTL_SECONDS,
            )
            _REQUEST_TIMES[normalized_email] = [*recent, now]

        try:
            await asyncio.to_thread(cls._send_email, normalized_email, code)
        except (OSError, ValueError, smtplib.SMTPException) as exc:
            with _LOCK:
                _CHALLENGES.pop(normalized_email, None)
            logger.exception("Unable to deliver email login code")
            raise OtpDeliveryError("Email OTP delivery failed.") from exc

    @classmethod
    def verify_login_code(cls, email: str, code: str) -> bool:
        normalized_email = email.casefold()
        settings = get_settings()
        now = time.monotonic()
        with _LOCK:
            challenge = _CHALLENGES.get(normalized_email)
            if challenge is None:
                return False
            if now >= challenge.expires_at or challenge.attempts >= settings.EMAIL_OTP_MAX_ATTEMPTS:
                _CHALLENGES.pop(normalized_email, None)
                return False

            challenge.attempts += 1
            expected = cls._digest(normalized_email, code)
            if not hmac.compare_digest(challenge.digest, expected):
                if challenge.attempts >= settings.EMAIL_OTP_MAX_ATTEMPTS:
                    _CHALLENGES.pop(normalized_email, None)
                return False

            _CHALLENGES.pop(normalized_email, None)
            return True

    @staticmethod
    def _digest(email: str, code: str) -> str:
        settings = get_settings()
        return hmac.new(
            settings.SECRET_KEY.encode("utf-8"),
            f"{email}:{code}".encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

    @staticmethod
    def _send_email(email: str, code: str) -> None:
        settings = get_settings()
        message = EmailMessage()
        message["Subject"] = "Your InsureAI sign-in code"
        message["From"] = settings.SMTP_FROM
        message["To"] = email
        message.set_content(
            f"Your InsureAI sign-in code is {code}. "
            f"It expires in {max(1, settings.EMAIL_OTP_TTL_SECONDS // 60)} minutes. "
            "If you did not request this code, you can ignore this email."
        )

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            if settings.SMTP_USE_STARTTLS:
                smtp.starttls()
            if settings.SMTP_USERNAME:
                smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            smtp.send_message(message)
