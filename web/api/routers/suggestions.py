"""Suggested listings built from the forecast. Filled in by issue #13."""
from fastapi import APIRouter

router = APIRouter(prefix="/suggestions", tags=["suggestions"])
