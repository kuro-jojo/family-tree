from http import HTTPStatus
import os
from typing import Any

from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from api.routers.tree import router as tree_router
from fastapi.middleware.cors import CORSMiddleware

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
async def validation_exception_handler(request:Any, exc: RequestValidationError):
    # message = "Validation errors:"
    # for error in exc.errors():
    #     message += f"\nField: {error['loc']}, Error: {error['msg']}"
    # return PlainTextResponse(message, status_code=400)
    # TODO: add logging here
    raise HTTPException(status_code=HTTPStatus.BAD_REQUEST, detail="Missing required values.")


router = APIRouter(prefix="/api/v1")

router.include_router(tree_router)

app.include_router(router)
