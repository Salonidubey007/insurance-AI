"""FastAPI application entry point for InsureAI."""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.csv_store import initialize_store
from app.middleware.logging import LoggingMiddleware
from app.api import (
    auth, users, policies, recommendations, chat, feedback, search, risk,
    comparison, companies, advisors, insurer, admin, journeys, insurance_health,
    reports, fraud, simulations,
)

settings = get_settings()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("insureai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle."""
    logger.info("InsureAI API starting up...")
    initialize_store()
    logger.info("Local CSV data is ready.")
    yield
    logger.info("InsureAI API shutting down.")


app = FastAPI(
    title="InsureAI Intelligence Platform",
    description=(
        "Insurance Intelligence, Protection Planning, Fraud Prevention, and Financial Risk Advisory Platform."
    ),
    version=settings.APP_VERSION,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# ── Middleware ───────────────────────────────────────────────────────────────
app.add_middleware(LoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(policies.router)
app.include_router(recommendations.router)
app.include_router(chat.router)
app.include_router(feedback.router)
app.include_router(search.router)
app.include_router(risk.router)
app.include_router(comparison.router)
app.include_router(companies.router)
app.include_router(advisors.router)
app.include_router(insurer.router)
app.include_router(admin.router)
app.include_router(journeys.router)
app.include_router(insurance_health.router)
app.include_router(reports.router)
app.include_router(fraud.router)
app.include_router(simulations.router)


# ── Health ───────────────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }


@app.get("/", tags=["Root"])
async def root():
    return {"message": f"Welcome to {settings.APP_NAME} API. Visit /api/docs for documentation."}
