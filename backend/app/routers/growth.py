import logging
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import User
from app.routers.auth import current_user
from app.services.campaign import get_model
from app.services.growth import analyze

router = APIRouter(prefix="/api/growth", tags=["AI Growth"])


class GrowthRequest(BaseModel):
    goal: str = Field(min_length=5, max_length=1000)
    days: int = Field(default=30, ge=1, le=365)


@router.post("/analyze")
def growth(data: GrowthRequest, user: User = Depends(current_user), db: Session = Depends(get_db)):
    try:
        return analyze(data.goal, data.days, db, user, get_model())
    except Exception as exc:
        logging.getLogger(__name__).warning("Growth analysis failed: %s", type(exc).__name__)
        raise HTTPException(
            502, "Growth analysis unavailable; check model configuration and quota"
        ) from exc
