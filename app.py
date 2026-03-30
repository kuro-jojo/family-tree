import os

from fastapi import APIRouter, FastAPI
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

router = APIRouter(prefix="/api/v1")

router.include_router(tree_router)

app.include_router(router)
