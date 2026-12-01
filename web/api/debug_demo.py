"""Temporary route for the Render deploy test (issue #6). Issue #10 deletes this file.

Runs the real model on the synthetic demo bakery and reports timings and memory, so the first
deploy shows whether the model fits and how fast it answers. Off unless ENABLE_DEBUG_ROUTES=1.
"""
import os
import time

from fastapi import APIRouter, Request

from deps import ApiError

router = APIRouter(tags=["debug"])


def memory_mb():
    """Resident memory of this process in MB, or None if it cannot be read."""
    try:
        import psutil

        return round(psutil.Process().memory_info().rss / 1e6, 1)
    except Exception:
        try:
            with open("/proc/self/status") as f:
                for line in f:
                    if line.startswith("VmRSS:"):
                        return round(int(line.split()[1]) / 1e3, 1)
        except OSError:
            pass
    return None


@router.get("/debug/forecast-demo")
def forecast_demo(request: Request):
    if os.getenv("ENABLE_DEBUG_ROUTES") != "1":
        raise ApiError(404, "not_found", "Not found.")
    model = request.app.state.model
    if model is None:
        raise ApiError(503, "model_unavailable", "The model did not load: " + str(request.app.state.model_error))

    from surplusiq import data, recommend

    t0 = time.perf_counter()
    raw = data.demo_store()                                   # synthetic bakery: made-up data
    clean, _ = data.standardize_upload(raw)
    hist = recommend.build_history(clean)
    t1 = time.perf_counter()
    out = recommend.forecast(model, hist)
    t2 = time.perf_counter()

    return {
        "data_label": "demo",
        "note": "Synthetic bakery. Shows that the real model runs on this host; not results for any real store.",
        "target_date": str(out.attrs["target"].date()),
        "timings_seconds": {"prepare_history": round(t1 - t0, 3), "forecast": round(t2 - t1, 3),
                            "model_load_at_startup": request.app.state.model_load_seconds},
        "memory_mb": memory_mb(),
        "items": [
            {k: (v.item() if hasattr(v, "item") else v) for k, v in row.items()}
            for row in out[["item", "forecast_median", "low_10", "high_90", "recommended_make",
                            "expected_leftover", "chance_sell_out", "habit_make", "surplus_to_list",
                            "history_days", "confidence"]].to_dict("records")
        ],
    }
