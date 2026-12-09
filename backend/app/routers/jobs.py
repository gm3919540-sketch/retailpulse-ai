from datetime import datetime, timezone, timedelta
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text, select, func
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import User
from app.models.delivery import Delivery
from app.routers.auth import admin, current_user
from app.routers.delivery import campaign
from app.services.messaging import MessagingSettings

router = APIRouter(prefix="/api", tags=["Background Jobs & Analytics"])


class JobInput(BaseModel):
    run_at: datetime | None = None


@router.post("/campaigns/{ident}/jobs", status_code=202)
def enqueue(ident: str, data: JobInput, user: User = Depends(admin), db: Session = Depends(get_db)):
    obj = campaign(db, user, ident)
    if obj.status != "APPROVED":
        raise HTTPException(409, "Approval required")
    cfg = MessagingSettings()
    mode = "DRY_RUN" if cfg.DRY_RUN else "LIVE"
    if not cfg.DRY_RUN and obj.channel == "whatsapp":
        raise HTTPException(409, "Live WhatsApp unavailable")
    now = datetime.now(timezone.utc)
    when = data.run_at or now
    if (
        when.tzinfo is None
        or (data.run_at is not None and when <= now)
        or when > now + timedelta(days=30)
    ):
        raise HTTPException(
            422, "Choose a future timezone-aware date within 30 days, or leave blank"
        )
    p = {"id": str(uuid4()), "org": user.organization_id, "cid": ident, "mode": mode, "when": when}
    db.execute(
        text(
            "INSERT INTO dispatch_jobs(id,organization_id,campaign_id,mode,status,run_at) VALUES (:id,:org,:cid,:mode,'QUEUED',:when) ON CONFLICT(campaign_id,mode) DO NOTHING"
        ),
        p,
    )
    row = (
        db.execute(
            text(
                "SELECT * FROM dispatch_jobs WHERE organization_id=:org AND campaign_id=:cid AND mode=:mode"
            ),
            p,
        )
        .mappings()
        .one()
    )
    db.commit()
    return dict(row)


@router.get("/jobs/{ident}")
def job(ident: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = (
        db.execute(
            text("SELECT * FROM dispatch_jobs WHERE id=:id AND organization_id=:org"),
            {"id": ident, "org": user.organization_id},
        )
        .mappings()
        .first()
    )
    if not row:
        raise HTTPException(404, "Job not found")
    return dict(row)


@router.get("/jobs")
def jobs(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return [
        dict(r)
        for r in db.execute(
            text(
                "SELECT * FROM dispatch_jobs WHERE organization_id=:org ORDER BY created_at DESC LIMIT 100"
            ),
            {"org": user.organization_id},
        ).mappings()
    ]


@router.get("/analytics/deliveries")
def analytics(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.execute(
        select(Delivery.mode, Delivery.status, func.count())
        .where(Delivery.organization_id == user.organization_id)
        .group_by(Delivery.mode, Delivery.status)
    )
    return [{"mode": m, "status": s, "count": n} for m, s, n in rows]
