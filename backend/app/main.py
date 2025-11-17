from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.db.base import Base
from app.db.session import engine
from app.routes.auth import router as auth_router
from app.routes.stock import router as stock_router
from app.routes.chatbot import router as chatbot_router

import app.models

from app.scripts.seed_products import main as run_seed_products

app = FastAPI(title="Estoque API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    run_seed_products()

@app.get("/health")
def health():
    return {"status": "ok"}

app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(stock_router)
app.include_router(chatbot_router)
