
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import create_tables
from routes import router
from auth import seed_demo_user
from config import FRONTEND_URL


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    seed_demo_user()
    yield


app = FastAPI(
    title="Thumbly API",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        FRONTEND_URL,
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
@app.get("/health")
async def health_check():
    return {"status": "ok"}