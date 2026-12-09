from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class AISettings(BaseSettings):
    GOOGLE_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env", extra="ignore"
    )


def get_model():
    from langchain_google_genai import ChatGoogleGenerativeAI

    cfg = AISettings()
    if not cfg.GOOGLE_API_KEY:
        raise ValueError("GOOGLE_API_KEY missing")
    return ChatGoogleGenerativeAI(
        model=cfg.GEMINI_MODEL,
        google_api_key=cfg.GOOGLE_API_KEY,
        temperature=0,
        max_retries=3,
        timeout=120,
    )
