from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError


def scoped(db, model, user, ident):
    obj = db.scalar(
        select(model).where(model.id == ident, model.organization_id == user.organization_id)
    )
    if obj is None:
        raise HTTPException(404, "Not found")
    return obj


def view(obj):
    return {c.name: getattr(obj, c.name) for c in obj.__table__.columns}


def commit(db):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Duplicate or invalid record")
