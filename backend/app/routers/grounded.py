from collections import Counter
import logging
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import User
from app.models.retail import Customer
from app.models.campaign import Campaign
from app.routers.auth import admin
from app.routers.retail import segments
from app.services.copilot import build_tools
from app.services.knowledge import retrieve
from app.services.campaign import get_model
from app.services.grounded import run

router = APIRouter(prefix="/api/grounded", tags=["Grounded Marketing"])


class Request(BaseModel):
    goal: str = Field(min_length=5, max_length=1000)
    channel: Literal["email", "sms", "whatsapp"] = "email"
    days: int = Field(default=30, ge=1, le=365)


@router.post("/campaigns")
def create(data: Request, user: User = Depends(admin), db: Session = Depends(get_db)):
    consent = getattr(Customer, data.channel + "_consent")
    contact = Customer.email if data.channel == "email" else Customer.phone

    def audience():
        ids = set(
            db.scalars(
                select(Customer.id).where(
                    Customer.organization_id == user.organization_id,
                    consent.is_(True),
                    contact.is_not(None),
                    contact != "",
                )
            )
        )
        return [r for r in segments(user, db) if r["customer_id"] in ids]

    eligible = audience()
    counts = dict(Counter(r["segment"] for r in eligible))
    counts["All"] = len(eligible)
    if not eligible:
        raise HTTPException(409, "No consent-eligible customers")
    try:
        tools = {t.name: t for t in build_tools(db, user)}
        args = {
            "get_sales_report": {"days": data.days},
            "get_top_products": {"days": data.days},
            "get_top_customers": {},
            "get_inactive_customers": {},
            "get_low_stock_products": {"threshold": 20},
            "get_customer_segments": {},
        }
        evidence = {n: tools[n].invoke(a) for n, a in args.items()}
        sources = retrieve(
            db,
            user.organization_id,
            data.goal + " Approved marketing offers, eligibility, product and shipping policies",
        )
        result = run(data.goal, data.channel, evidence, sources, counts, get_model())
    except Exception as exc:
        logging.getLogger(__name__).warning("Grounded workflow failed: %s", type(exc).__name__)
        raise HTTPException(502, "Grounded workflow unavailable") from exc
    response = {
        **result,
        "sources": sources,
        "eligible_counts": counts,
        "campaign_id": None,
        "status": "NEEDS_REVISION",
    }
    if not result["review"]["passed"]:
        return response
    segment = result["strategy"]["segment"]
    selected = [r for r in audience() if segment == "All" or r["segment"] == segment][:10]
    if not selected:
        raise HTTPException(409, "Audience no longer eligible")
    obj = Campaign(
        organization_id=user.organization_id,
        goal=data.goal,
        channel=data.channel,
        status="DRAFT",
        plan={
            "segment": segment,
            "rationale": result["strategy"]["rationale"],
            "sources": sources,
            "review": result["review"],
        },
        drafts=[
            {"customer_id": r["customer_id"], "text": result["content"]["text"]} for r in selected
        ],
    )
    db.add(obj)
    db.commit()
    return {
        **response,
        "campaign_id": obj.id,
        "status": "NEEDS_HUMAN_REVIEW",
        "recipient_count": len(selected),
    }
