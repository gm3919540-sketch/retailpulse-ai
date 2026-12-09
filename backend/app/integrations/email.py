from email.message import EmailMessage
import smtplib


def send_email(cfg, recipient, text):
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
