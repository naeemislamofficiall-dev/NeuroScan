"""Application settings, loaded from environment variables only."""

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# Product rule from the setup guide (section 4.9), not an environment setting.
PASSWORD_MIN_LENGTH = 10
PASSWORD_MAX_BYTES = 72  # bcrypt ignores or rejects anything longer
MIN_IMAGE_SIDE_PX = 128
BYTES_PER_MB = 1024 * 1024


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite+pysqlite:///./dev.db"

    jwt_secret: str = Field(min_length=32)
    jwt_algorithm: str = "HS256"
    session_idle_minutes: int = 30
    cookie_name: str = "neuroscan_session"
    cookie_secure: bool = False
    login_max_attempts: int = 5
    login_lock_minutes: int = 15
    login_ip_max_attempts: int = 30
    login_ip_window_seconds: int = 60

    seed_admin_email: str = "admin@example.com"
    seed_admin_password: str = ""
    seed_admin_name: str = "System Admin"
    seed_admin_must_change_password: bool = False

    predictor_backend: Literal["mock", "onnx"] = "mock"
    model_path: str = "ml/models/classifier_v1.onnx"
    model_version: str = "mock-0.0.1"
    confidence_threshold: float = 0.70

    storage_dir: str = "storage"
    max_upload_mb: int = 20

    cors_origins: str = "http://localhost:3000"

    env: str = "prod"
    enable_docs: bool = False

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * BYTES_PER_MB

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
