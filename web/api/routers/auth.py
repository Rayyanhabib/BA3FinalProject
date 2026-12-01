"""Sign-up, sign-in and session routes. Filled in by issue #9."""
from fastapi import APIRouter

router = APIRouter(prefix="/auth", tags=["auth"])
