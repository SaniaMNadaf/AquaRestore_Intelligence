
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, add_observation_provenance_columns, engine
from .import models
from .auth import router as auth_router
from .water_bodies import router as water_body_router
from .restoration import router as restoration_router
from .observations import router as observation_router
from .analysis import router as analysis_router

# Create database tables
Base.metadata.create_all(bind=engine)
add_observation_provenance_columns()

app = FastAPI(
    
    title="AquaRestore Intelligence API",
    description="Lake Restoration Tracking and Environmental Intelligence Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(water_body_router)
app.include_router(restoration_router)
app.include_router(observation_router)
app.include_router(analysis_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to AquaRestore Intelligence",
        "status": "running"
    }


@app.get("/api/health")
def health_check():
    return {
        "project": "AquaRestore Intelligence",
        "backend": "FastAPI",
        "database": "SQLite",
        "status": "healthy"
    }
