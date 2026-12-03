"""Preserved ASGI entry point for ANVIKSHA backend (run with `python -m uvicorn main:app`)."""

from app.main import app, create_app

__all__ = ["app", "create_app"]
