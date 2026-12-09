from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "RetailPulse AI"
    DATABASE_URL: str
    REDIS_URL: str
    JWT_SECRET_KEY: str
    DRY_RUN: bool = True
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env", extra="ignore"
    )


settings = Settings()
