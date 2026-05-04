from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/app/core/config.py -> repo root is parents[3]
_REPO_ROOT = Path(__file__).resolve().parents[3]
_BACKEND_ROOT = Path(__file__).resolve().parents[2]
_ENV_FILES = tuple(
    p
    for p in (_REPO_ROOT / ".env", _BACKEND_ROOT / ".env")
    if p.is_file()
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_ENV_FILES if _ENV_FILES else (".env",),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "GeoQuiz API"
    debug: bool = False

    database_url: str = "postgresql+psycopg://geoquiz:geoquiz@localhost:5432/geoquiz"
    redis_url: str = "redis://localhost:6379/0"

    secret_key: str = "change-me-in-production"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    espocrm_enabled: bool = False
    espocrm_base_url: str = "http://localhost:8080"
    espocrm_api_key: str = ""
    espocrm_session_entity_type: str = "Session"
    espocrm_field_quiz_id: str = "quiz_id"
    espocrm_field_teacher_id: str = "teacher_id"
    espocrm_field_code: str = "code"
    espocrm_field_status: str = "status"
    espocrm_field_started_at: str = "started_at"
    espocrm_field_ended_at: str = "ended_at"


@lru_cache
def get_settings() -> Settings:
    return Settings()


def get_cors_origin_list() -> list[str]:
    return [o.strip() for o in get_settings().cors_origins.split(",") if o.strip()]
