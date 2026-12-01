from starlette.middleware.cors import CORSMiddleware
from app.core.exceptions import (
    AppException,
    app_exception_handler,
    http_exception_handler,
    validation_exception_handler,
    general_exception_handler
)
from fastapi import HTTPException
from fastapi.exceptions import RequestValidationError
from app.routers import issues
from fastapi import FastAPI
from app.routers import users
from app.db.database import engine, Base
from app import models
from app.routers import comments
from app.routers import projects
from app.routers import auth

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Issue Tracker API",
    description="API for managing projects, issues and comments",
    version="1.0.0",
    exception_handlers={
        AppException: app_exception_handler,
        HTTPException: http_exception_handler,
        RequestValidationError: validation_exception_handler,
        Exception: general_exception_handler
    }
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(projects.router)
app.include_router(issues.router)
app.include_router(comments.router)


@app.get("/")
def root():
    return {
        "message": "Welcome to Issue Tracker API"
    }
