from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import User
from app.models.retail import Customer
from app.models.campaign import Campaign
from app.routers.auth import current_user, admin
from app.routers.retail import segments, view, scoped
from app.services.campaign import generate, get_model

router = APIRouter(prefix="/api/campaigns", tags=["Campaigns"])


class CampaignInput(BaseModel):
    goal: str = Field(min_length=5, max_length=1000)
    channel: Literal["email", "sms", "whatsapp"]


class Decision(BaseModel):
    approve: bool


def model_dependency():
    try:
        return get_model()
    except Exception:
        raise HTTPException(503, "Gemini configuration unavailable")


@router.post("", status_code=201)
def create(
    data: CampaignInput,
    user: User = Depends(admin),
    db: Session = Depends(get_db),
    model=Depends(model_dependency),
):
    consent = getattr(Customer, data.channel + "_consent")
    eligible = set(
        db.scalars(
            select(Customer.id).where(
                Customer.organization_id == user.organization_id, consent.is_(True)
            )
        )
    )
    audience = [
        {k: v for k, v in row.items() if k != "name"}
        for row in segments(user, db)
        if row["customer_id"] in eligible
    ]
    try:
        plan, drafts = generate(data.goal, data.channel, audience, model)
    except Exception:
        import traceback

        traceback.print_exc()
        raise HTTPException(502, "AI generation failed; check configuration or quota")
    obj = Campaign(
        organization_id=user.organization_id,
        goal=data.goal,
        channel=data.channel,
        plan=plan,
        drafts=drafts,
    )
    db.add(obj)
    db.commit()
    return view(obj)


@router.get("")
def list_campaigns(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return [
        view(x)
        for x in db.scalars(
            select(Campaign)
            .where(Campaign.organization_id == user.organization_id)
            .order_by(Campaign.id)
            .limit(100)
        )
    ]


@router.get("/{ident}")
def get_campaign(ident: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return view(scoped(db, Campaign, user, ident))


@router.post("/{ident}/decision")
def decide(ident: str, data: Decision, user: User = Depends(admin), db: Session = Depends(get_db)):
    obj = scoped(db, Campaign, user, ident)
    if data.approve and not obj.drafts:
        raise HTTPException(409, "No recipients to approve")
    result = db.execute(
        update(Campaign)
        .where(
            Campaign.id == ident,
            Campaign.organization_id == user.organization_id,
            Campaign.status == "DRAFT",
        )
        .values(status="APPROVED" if data.approve else "REJECTED")
    )
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(409, "Campaign already decided")
    db.commit()
    db.refresh(obj)
    return view(obj)
