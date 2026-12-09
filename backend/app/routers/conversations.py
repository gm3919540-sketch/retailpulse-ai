from uuid import uuid4
import logging
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import User
from app.routers.auth import current_user
from app.services.campaign import get_model
from app.services.conversations import saver, graph

router = APIRouter(prefix="/api/conversations", tags=["AI Conversations"])


class Create(BaseModel):
    title: str = Field(default="Business analysis", min_length=1, max_length=120)


class Message(BaseModel):
    question: str = Field(min_length=3, max_length=2000)


def params(user, ident=None):
    return {"org": user.organization_id, "uid": user.id, "id": ident}


def owned(db, user, ident, lock=False):
    row = db.execute(
        text(
            "SELECT id FROM ai_conversations WHERE id=:id AND organization_id=:org AND user_id=:uid"
            + (" FOR UPDATE" if lock else "")
        ),
        params(user, ident),
    ).first()
    if not row:
        raise HTTPException(404, "Conversation not found")
    return {"configurable": {"thread_id": ident}}


@router.post("", status_code=201)
def create(data: Create, user: User = Depends(current_user), db: Session = Depends(get_db)):
    ident = str(uuid4())
    db.execute(
        text(
            "INSERT INTO ai_conversations(id,organization_id,user_id,title) VALUES (:id,:org,:uid,:title)"
        ),
        {**params(user, ident), "title": data.title},
    )
    db.commit()
    return {"id": ident, "title": data.title}


@router.get("")
def listing(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return [
        dict(r)
        for r in db.execute(
            text(
                "SELECT id,title,created_at FROM ai_conversations WHERE organization_id=:org AND user_id=:uid ORDER BY created_at DESC LIMIT 100"
            ),
            params(user),
        ).mappings()
    ]


@router.post("/{ident}/messages")
def message(
    ident: str, data: Message, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    cfg = owned(db, user, ident, True)
    try:
        with saver() as cp:
            result = graph(db, user, get_model(), cp).invoke({"question": data.question}, cfg)
        return {
            "answer": result["answer"],
            "review": result["review"],
            "metrics": result["metrics"],
        }
    except Exception as exc:
        logging.getLogger(__name__).warning("Conversation failed: %s", type(exc).__name__)
        raise HTTPException(502, "Conversation execution failed") from exc


@router.get("/{ident}/messages")
def history(ident: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    cfg = owned(db, user, ident, True)
    with saver() as cp:
        item = cp.get_tuple(cfg)
        return [] if item is None else item.checkpoint.get("channel_values", {}).get("history", [])


@router.delete("/{ident}", status_code=204)
def delete(ident: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned(db, user, ident, True)
    with saver() as cp:
        cp.delete_thread(ident)
    db.execute(
        text("DELETE FROM ai_conversations WHERE id=:id AND organization_id=:org AND user_id=:uid"),
        params(user, ident),
    )
    db.commit()
