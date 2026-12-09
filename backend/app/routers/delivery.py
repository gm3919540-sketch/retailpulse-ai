from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import User
from app.models.campaign import Campaign
from app.models.retail import Customer
from app.models.delivery import Delivery
from app.routers.auth import admin, current_user
from app.services.messaging import MessagingSettings, send

router = APIRouter(prefix="/api/campaigns", tags=["Delivery"])


def records(db, user, ident):
    return [
        {
            "id": d.id,
            "customer_id": d.customer_id,
            "mode": d.mode,
            "status": d.status,
            "provider_id": d.provider_id,
        }
        for d in db.scalars(
            select(Delivery).where(
                Delivery.organization_id == user.organization_id, Delivery.campaign_id == ident
            )
        )
    ]


def campaign(db, user, ident):
    obj = db.scalar(
        select(Campaign).where(
            Campaign.id == ident, Campaign.organization_id == user.organization_id
        )
    )
    if obj is None:
        raise HTTPException(404, "Campaign not found")
    return obj


@router.get("/{ident}/deliveries")
def list_deliveries(ident: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    campaign(db, user, ident)
    return records(db, user, ident)


@router.post("/{ident}/dispatch")
def dispatch(ident: str, user: User = Depends(admin), db: Session = Depends(get_db)):
    obj = campaign(db, user, ident)
    if obj.status != "APPROVED":
        raise HTTPException(409, "Approval required")
    cfg = MessagingSettings()
    mode = "DRY_RUN" if cfg.DRY_RUN else "LIVE"
    if not cfg.DRY_RUN and obj.channel == "whatsapp":
        raise HTTPException(409, "Live WhatsApp template mapping not enabled")
    for draft in obj.drafts:
        cid = draft["customer_id"]
        customer = db.scalar(
            select(Customer).where(
                Customer.id == cid, Customer.organization_id == user.organization_id
            )
        )
        if customer is None:
            continue
        recipient = customer.email if obj.channel == "email" else customer.phone
        allowed = bool(recipient and getattr(customer, obj.channel + "_consent"))
        d = Delivery(
            organization_id=user.organization_id,
            campaign_id=ident,
            customer_id=cid,
            mode=mode,
            status="PENDING" if allowed else "SKIPPED",
        )
        db.add(d)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            continue
        if not allowed:
            continue
        # Persist reservation before external I/O; uncertain outcomes are not retried automatically.
        try:
            db.refresh(customer)
            if (
                not getattr(customer, obj.channel + "_consent")
                or (customer.email if obj.channel == "email" else customer.phone) != recipient
            ):
                d.status = "SKIPPED"
            else:
                d.provider_id = send(cfg, obj.channel, recipient, draft["text"])
                d.status = "SIMULATED" if cfg.DRY_RUN else "SUBMITTED"
        except Exception as e:
            import httpx

            if isinstance(e, httpx.HTTPStatusError):
                error = e.response.json()
                print("Provider status:", e.response.status_code)
                print("Provider error code:", error.get("code"))
                print("Provider message:", error.get("message"))
            else:
                print("Delivery error type:", type(e).__name__)

            d.status = "UNKNOWN"
        db.commit()
    return records(db, user, ident)
