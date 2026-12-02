import json
import os
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from typing import Any

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import DeclarativeBase

from app.config import get_settings


class Base(DeclarativeBase):
    pass


def get_database_url() -> str:
    running_on_azure = bool(
        os.getenv("WEBSITE_SITE_NAME") or os.getenv("WEBSITE_INSTANCE_ID")
    )
    configured_url = get_settings().DATABASE_URL
    if configured_url:
        url = make_url(configured_url)
        if running_on_azure and url.get_backend_name() != "mssql":
            raise RuntimeError(
                "Azure App Service requires DATABASE_URL to use Azure SQL "
                "with the mssql+pyodbc driver."
            )
        synchronous_drivers = {
            "sqlite+aiosqlite": "sqlite",
            "mssql+aioodbc": "mssql+pyodbc",
        }
        drivername = synchronous_drivers.get(url.drivername)
        if drivername:
            url = url.set(drivername=drivername)
        return url.render_as_string(hide_password=False)

    if running_on_azure:
        raise RuntimeError(
            "DATABASE_URL is required on Azure App Service. Configure it to "
            "point to your Azure SQL database; SQLite is only a local default."
        )

    backend_dir = Path(__file__).resolve().parents[2]
    database_path = backend_dir / "data" / "local" / "insureai.db"
    database_path.parent.mkdir(parents=True, exist_ok=True)
    return f"sqlite:///{database_path.as_posix()}"


def _json_default(value: Any) -> Any:
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    model_dump = getattr(value, "model_dump", None)
    if callable(model_dump):
        return model_dump(mode="json")
    raise TypeError(f"Object of type {type(value).__name__} is not JSON serializable")


def _make_engine(database_url: str) -> Engine:
    url = make_url(database_url)
    options: dict[str, Any] = {
        "pool_pre_ping": True,
        "json_serializer": lambda value: json.dumps(
            value, ensure_ascii=False, default=_json_default,
        ),
    }
    if url.get_backend_name() == "sqlite":
        if (
            url.database
            and url.database != ":memory:"
            and not url.database.startswith("file:")
            and url.query.get("mode") != "memory"
        ):
            Path(url.database).expanduser().parent.mkdir(parents=True, exist_ok=True)
        options["connect_args"] = {"check_same_thread": False, "timeout": 30}
    database_engine = create_engine(url, **options)

    if database_engine.dialect.name == "sqlite":
        @event.listens_for(database_engine, "connect")
        def enable_sqlite_foreign_keys(connection, _):
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return database_engine


engine = _make_engine(get_database_url())


def get_engine() -> Engine:
    return engine


def configure_database(database_url: str) -> Engine:
    global engine
    previous_engine = engine
    engine = _make_engine(database_url)
    previous_engine.dispose()
    return engine
