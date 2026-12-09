from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from app.integrations.email import send_email
from app.integrations.twilio import send_twilio


class MessagingSettings(BaseSettings):
    DRY_RUN: bool = True
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM: str = ""
    META_TOKEN: str = ""
    META_PHONE_ID: str = ""
    META_GRAPH_VERSION: str = ""
    META_TEMPLATE: str = ""
    META_LANGUAGE: str = "en_US"
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env", extra="ignore"
    )


def send(cfg, channel, recipient, text):
    if cfg.DRY_RUN:
        return None
    if channel == "email":
        return send_email(cfg, recipient, text)
    if channel == "sms":
        return send_twilio(cfg, recipient, text)
    raise ValueError("Live WhatsApp template mapping not enabled")
