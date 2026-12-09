from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


async def safe_validation_error(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={
            "detail": [
                {
                    "loc": list(e["loc"]),
                    "type": e["type"],
                    "msg": "Invalid value" if e["type"] == "value_error" else e["msg"],
                }
                for e in exc.errors()
            ]
        },
    )
