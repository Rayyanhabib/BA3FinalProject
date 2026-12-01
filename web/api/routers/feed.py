"""Sales feed and CSV upload. Filled in by issue #12."""
from fastapi import APIRouter

router = APIRouter(prefix="/feed", tags=["feed"])
