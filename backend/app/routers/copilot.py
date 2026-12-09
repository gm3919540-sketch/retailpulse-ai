import logging
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import User
from app.routers.auth import current_user
from app.services.campaign import get_model
from app.services.copilot import ask

router = APIRouter(prefix="/api/copilot", tags=["AI Copilot"])


class Question(BaseModel):
    question: str = Field(min_length=3, max_length=1000)


@router.post("/ask")
def query(data: Question, user: User = Depends(current_user), db: Session = Depends(get_db)):
    try:
        return ask(data.question, db, user, get_model())
    except Exception as exc:
        logging.getLogger(__name__).warning("Copilot failed: %s", type(exc).__name__)
        raise HTTPException(
            502, "Copilot unavailable; check model configuration and quota"
        ) from exc
