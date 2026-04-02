import os
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import search, races, telemetry

app = FastAPI(title="F1 Search API", version="1.0.0")

# Allow requests from Next.js dev server and Vercel
ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:3000,http://localhost:3001"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(search.router, prefix="/api")
app.include_router(races.router, prefix="/api")
app.include_router(telemetry.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok"}
