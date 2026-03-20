from fastapi import APIRouter, FastAPI
from api.routers.tree import router as tree_router

app = FastAPI(
    title="Kuro Family Tree API",
    version="1.0.0",
)

router = APIRouter(prefix="/api/v1")

router.include_router(tree_router)

app.include_router(router)
