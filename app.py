import os
from http import HTTPStatus
from typing import Any

from fastapi import APIRouter, FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse

from api.routers.tree import router as tree_router

app = FastAPI(
    title="Kuro Family Tree API",
    version="1.0.0",
)

origins = os.getenv("ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Any, exc: RequestValidationError):
    fields = {}
    for error in exc.errors():
        fields[error["loc"][1]] = error["msg"]
    # TODO: add logging here
    return JSONResponse(status_code=HTTPStatus.BAD_REQUEST, content= {
        "title" : "Validation Errors: missing required values",
        "fields" : fields
    })


router = APIRouter(prefix="/api/v1")

router.include_router(tree_router)

app.include_router(router)
