from fastapi import APIRouter, HTTPException, status
from app.db import store
from app.db.store import DuplicateUserError
from app.config import get_settings
from app.schemas.user import (
    LoginOtpChallenge,
    LoginOtpVerification,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
)
from app.utils.security import get_password_hash, verify_password, create_access_token, create_refresh_token
from app.services.email_otp import (
    EmailOtpService,
    OtpDeliveryError,
    OtpRateLimitError,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate):
    if store.get_user_by_email(str(user_data.email)):
        raise HTTPException(status_code=400, detail="Email already registered")
    try:
        return store.add_user({
            "email": str(user_data.email).casefold(),
            "hashed_password": get_password_hash(user_data.password),
            "full_name": user_data.full_name,
            "user_type": user_data.user_type,
            "dependents": 0,
            "risk_appetite": "Medium",
            "role": "user",
            "is_active": True,
        })
    except DuplicateUserError as exc:
        raise HTTPException(status_code=400, detail="Email already registered") from exc

@router.post("/login", response_model=Token | LoginOtpChallenge)
async def login(credentials: UserLogin):
    user = store.get_user_by_email(str(credentials.email))
    if not user or not verify_password(credentials.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user["is_active"]:
        raise HTTPException(status_code=400, detail="Account is disabled")
    settings = get_settings()
    if settings.EMAIL_OTP_REQUIRED:
        if not EmailOtpService.is_configured():
            raise HTTPException(
                status_code=503,
                detail="Email verification is enabled but SMTP is not configured.",
            )
        try:
            await EmailOtpService.send_login_code(user["email"])
        except OtpRateLimitError as exc:
            raise HTTPException(status_code=429, detail=str(exc)) from exc
        except OtpDeliveryError as exc:
            raise HTTPException(
                status_code=503,
                detail="Unable to send a verification email. Please try again later.",
            ) from exc
        return LoginOtpChallenge()

    return _create_tokens(user)


@router.post("/verify-otp", response_model=Token)
async def verify_login_otp(verification: LoginOtpVerification):
    email = str(verification.email).casefold()
    user = store.get_user_by_email(email)
    if not user or not user["is_active"]:
        raise HTTPException(status_code=401, detail="Invalid or expired verification code")
    if not EmailOtpService.verify_login_code(email, verification.code):
        raise HTTPException(status_code=401, detail="Invalid or expired verification code")
    return _create_tokens(user)


def _create_tokens(user: dict) -> Token:
    token_data = {"sub": str(user["id"]), "email": user["email"], "role": user["role"]}
    access_token = create_access_token(data=token_data)
    refresh_token = create_refresh_token(data=token_data)
    return Token(access_token=access_token, refresh_token=refresh_token)
