from celery import Celery
from celery.schedules import schedule
from sqlalchemy import text
from app.core.config import settings
from app.core.database import SessionLocal
from app.models import User
from app.routers.delivery import dispatch
from app.services.messaging import MessagingSettings

celery = Celery("retailpulse", broker=settings.REDIS_URL)
celery.conf.update(
    task_ignore_result=True,
    task_acks_late=False,
    broker_connection_retry_on_startup=True,
    timezone="UTC",
    beat_schedule={"poll-dispatch-jobs": {"task": "retailpulse.poll", "schedule": schedule(5)}},
)


def final_status(statuses):
    return (
        "NEEDS_REVIEW"
        if not statuses or any(s in ("UNKNOWN", "PENDING") for s in statuses)
        else "COMPLETED"
    )


@celery.task(name="retailpulse.poll")
def poll():
    # Durable database queue; Redis only triggers polling. Atomic claim prevents competing workers.
    with SessionLocal() as db:
        job = (
            db.execute(
                text(
                    "SELECT * FROM dispatch_jobs WHERE status='QUEUED' AND run_at<=now() ORDER BY run_at LIMIT 1 FOR UPDATE SKIP LOCKED"
                )
            )
            .mappings()
            .first()
        )
        if not job:
            return
        job = dict(job)
        db.execute(text("UPDATE dispatch_jobs SET status='RUNNING' WHERE id=:id"), job)
        db.commit()
        status = "NEEDS_REVIEW"
        try:
            cfg = MessagingSettings()
            if job["mode"] != ("DRY_RUN" if cfg.DRY_RUN else "LIVE"):
                raise ValueError("Delivery mode changed")
            from sqlalchemy import select

            user = db.scalar(
                select(User)
                .where(User.organization_id == job["organization_id"], User.role == "ADMIN")
                .limit(1)
            )
            if user is None:
                raise ValueError("No admin")
            rows = dispatch(job["campaign_id"], user, db)
            status = final_status([r["status"] for r in rows if r["mode"] == job["mode"]])
        except Exception:
            db.rollback()
        db.execute(
            text("UPDATE dispatch_jobs SET status=:status WHERE id=:id"),
            {"status": status, "id": job["id"]},
        )
        db.commit()
