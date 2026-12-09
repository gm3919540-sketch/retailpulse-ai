from app.routers.jobs import router as jobs_router
from app.routers.conversations import router as conversations_router
from app.routers.grounded import router as grounded_router
from app.routers.knowledge import router as knowledge_router
from app.routers.growth import router as growth_router
from app.routers.copilot import router as copilot_router
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers.health import router
from app.routers.auth import router as auth_router
from app.routers.retail import router as retail_router
from app.routers.campaigns import router as campaign_router
from app.routers.delivery import router as delivery_router

app = FastAPI(title="RetailPulse AI", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["*"],
)
app.include_router(router)
app.include_router(auth_router)
app.include_router(retail_router)
app.include_router(campaign_router)
app.include_router(delivery_router)


@app.get("/")
def root():
    return {"message": "Welcome to RetailPulse AI", "version": "0.1.0"}


app.include_router(copilot_router)

app.include_router(growth_router)

app.include_router(knowledge_router)

app.include_router(grounded_router)

app.include_router(conversations_router)

app.include_router(jobs_router)

from fastapi.exceptions import RequestValidationError
from app.core.validation_errors import safe_validation_error

app.add_exception_handler(RequestValidationError, safe_validation_error)

from app.routers.bulk import router as bulk_router

app.include_router(bulk_router)
