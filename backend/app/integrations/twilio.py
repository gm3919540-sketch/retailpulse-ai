import httpx


def send_twilio(cfg, recipient, text):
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
