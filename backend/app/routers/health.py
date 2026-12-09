import logging
from fastapi import APIRouter, Depends, Response
from sqlalchemy import text
from sqlalchemy.orm import Session
from redis import Redis
from app.core.config import settings
from app.core.database import get_db

router = APIRouter(prefix="/api", tags=["Health"])
logger = logging.getLogger(__name__)


@router.get("/health")
def health(response: Response, db: Session = Depends(get_db)):
    database = redis = "down"
    try:
        db.execute(text("SELECT 1"))
        database = "up"
    except Exception:
        logger.warning("Database health check failed")
    try:
        with Redis.from_url(
            settings.REDIS_URL, socket_connect_timeout=2, socket_timeout=2
        ) as client:
            if client.ping():
                redis = "up"
    except Exception:
        logger.warning("Redis health check failed")
    healthy = database == redis == "up"
    if not healthy:
        response.status_code = 503
    return {
        "application": settings.APP_NAME,
        "status": "healthy" if healthy else "degraded",
        "database": database,
        "redis": redis,
    }
