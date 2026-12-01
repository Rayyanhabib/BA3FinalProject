"""Store items, listings, orders, donations and the mode upgrade. Filled in by issue #11."""
from fastapi import APIRouter

router = APIRouter(prefix="/store", tags=["store"])
