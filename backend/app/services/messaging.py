from pathlib import Path
from email.message import EmailMessage
import smtplib
import httpx
from pydantic_settings import BaseSettings, SettingsConfigDict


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
        if not all((cfg.SMTP_HOST, cfg.SMTP_USER, cfg.SMTP_PASSWORD)):
            raise ValueError("SMTP not configured")
        msg = EmailMessage()
        msg["From"] = cfg.SMTP_USER
        msg["To"] = recipient
        msg["Subject"] = "A message from your retailer"
        msg.set_content(text)
        import ssl

        with smtplib.SMTP(cfg.SMTP_HOST, cfg.SMTP_PORT, timeout=15) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(cfg.SMTP_USER, cfg.SMTP_PASSWORD)
            smtp.send_message(msg)
        return None
    if channel == "sms":
        if not all((cfg.TWILIO_ACCOUNT_SID, cfg.TWILIO_AUTH_TOKEN, cfg.TWILIO_FROM)):
            raise ValueError("Twilio not configured")
        r = httpx.post(
            f"https://api.twilio.com/2010-04-01/Accounts/{cfg.TWILIO_ACCOUNT_SID}/Messages.json",
            auth=(cfg.TWILIO_ACCOUNT_SID, cfg.TWILIO_AUTH_TOKEN),
            data={"From": cfg.TWILIO_FROM, "To": recipient, "Body": text},
            timeout=15,
        )
        r.raise_for_status()
        return r.json()["sid"]
    # Live WhatsApp is deliberately blocked until an approved template can be mapped to the exact approved draft.
    raise ValueError("Live WhatsApp template mapping not enabled")
