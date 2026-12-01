"""Forecast and backtest routes. Filled in by issue #10."""
from fastapi import APIRouter

router = APIRouter(prefix="/forecast", tags=["forecast"])
