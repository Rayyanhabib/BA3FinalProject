"""Charity donation routes and the shared notifications routes. Filled in by issue #15."""
from fastapi import APIRouter

router = APIRouter(prefix="/charity", tags=["charity"])
notifications_router = APIRouter(prefix="/notifications", tags=["notifications"])
