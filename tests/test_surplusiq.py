"""Core logic tests. Run:  python -m pytest tests -q"""
import io
import pathlib
import sys

import numpy as np
import pandas as pd
import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from surplusiq.data import MIN_DAYS, UploadError, demo_store, standardize_upload  # noqa: E402
from surplusiq.features import FEATURES, build_features  # noqa: E402
from surplusiq.model import SurplusModel, expected_leftover, sellout_probability  # noqa: E402
from surplusiq.recommend import build_history, forecast, walk_forward  # noqa: E402

MODEL = ROOT / "models" / "surplusiq_v1"


@pytest.fixture(scope="module")
def model():
    return SurplusModel(MODEL)


@pytest.fixture(scope="module")
def hist():
    df, _ = standardize_upload(demo_store())
    return build_history(df)


# ------------------------------------------------------------------ features
def test_features_never_see_the_future():
    rng = np.random.RandomState(0)
    H = rng.poisson(5, (4, 60)).astype(float)
    dow = np.arange(60) % 7
    f1, _ = build_features(H, dow)
    H2 = H.copy()
    H2[:, 40:] = 999                                   # change the future
    f2, _ = build_features(H2, dow)
    for k in FEATURES:
        if k in ("discount", "event", "dow"):
            continue
        assert np.allclose(f1[k][:, :41], f2[k][:, :41], equal_nan=True), k


def test_feature_list_matches_model(model):
    assert model.features == FEATURES


# ------------------------------------------------------------------ upload validation
def _frame(days=30):
    d = pd.date_range("2026-01-01", periods=days)
    return pd.DataFrame({"date": d.repeat(2), "item": ["a", "b"] * days, "units_sold": np.arange(days * 2) % 9})


def test_valid_upload_and_aliases():
    df = _frame().rename(columns={"item": "Product", "units_sold": "Qty"})
    out, notes = standardize_upload(df)
    assert {"date", "item", "units_sold"} <= set(out.columns) and len(out) == 60


@pytest.mark.parametrize("drop", ["date", "item", "units_sold"])
def test_missing_required_column_gives_plain_error(drop):
    with pytest.raises(UploadError, match="Missing required"):
        standardize_upload(_frame().drop(columns=drop) if drop in _frame().columns else _frame())


def test_too_few_days_rejected():
    with pytest.raises(UploadError, match="distinct days"):
        standardize_upload(_frame(days=MIN_DAYS - 1))


def test_negative_and_bad_rows_are_dropped_with_note():
    df = _frame()
    df["date"] = df["date"].astype(str)                  # a CSV delivers dates as text
    df.loc[0, "units_sold"] = -5
    df.loc[1, "date"] = "not a date"
    out, notes = standardize_upload(df)
    assert len(out) == 58 and any("Dropped" in n for n in notes)


def test_duplicates_are_summed():
    df = pd.concat([_frame(), _frame()])
    out, notes = standardize_upload(df)
    assert len(out) == 60 and any("duplicate" in n for n in notes)


def test_empty_and_huge_files():
    with pytest.raises(UploadError):
        standardize_upload(pd.DataFrame())
    big = pd.DataFrame({"date": ["2026-01-01"] * 200_001, "item": ["a"] * 200_001, "units_sold": [1] * 200_001})
    with pytest.raises(UploadError, match="limit"):
        standardize_upload(big)


# ------------------------------------------------------------------ model and decisions
def test_quantiles_do_not_cross_and_are_nonnegative(model, hist):
    fc = forecast(model, hist)
    assert (fc["low_10"] <= fc["forecast_median"]).all() and (fc["forecast_median"] <= fc["high_90"]).all()
    assert (fc[["low_10", "forecast_median", "high_90", "recommended_make"]] >= 0).all().all()


def test_higher_service_level_makes_more_and_sells_out_less(model, hist):
    lo, hi = forecast(model, hist, service=0.6), forecast(model, hist, service=0.9)
    assert hi["recommended_make"].sum() > lo["recommended_make"].sum()
    assert hi["expected_leftover"].sum() >= lo["expected_leftover"].sum()
    assert hi["chance_sell_out"].mean() <= lo["chance_sell_out"].mean()


def test_decision_helpers_are_monotone():
    q = np.array([[2, 4, 6, 8, 10, 12, 14, 16, 18.0]])
    a = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
    assert expected_leftover([20], q, a)[0] > expected_leftover([10], q, a)[0] > expected_leftover([3], q, a)[0]
    assert sellout_probability([3], q, a)[0] > sellout_probability([20], q, a)[0]


def test_forecast_date_limits(model, hist):
    with pytest.raises(ValueError):
        forecast(model, hist, target_date=hist.dates[-1])           # not in the future
    with pytest.raises(ValueError):
        forecast(model, hist, target_date=hist.dates[-1] + pd.Timedelta(days=9))


def test_new_item_with_little_history_gets_a_cold_start_forecast(model):
    df = demo_store()
    last = df["date"].max()
    extra = pd.DataFrame({"date": pd.date_range(end=last, periods=3), "item": "New special", "units_sold": [5, 7, 6],
                          "made": [8, 8, 8], "sold_out": [0, 0, 0], "discount": 1.0, "event": 0, "price": 4.0})
    out, _ = standardize_upload(pd.concat([df, extra]))
    fc = forecast(model, build_history(out))
    row = fc[fc["item"] == "New special"].iloc[0]
    assert row["confidence"] == "cold start" and row["recommended_make"] >= 5


def test_sold_out_days_are_imputed_upward(model):
    df = demo_store()
    h = build_history(standardize_upload(df)[0])
    forecast(model, h)                                               # triggers prepare()
    so = h.sold_out & np.isfinite(h.sales)
    assert so.any() and (h.H_imp[so] >= h.sales[so] - 1e-9).all()


def test_walk_forward_uses_only_the_past(model):
    """Changing the last day's sales must not change the plan made for that same day."""
    df = demo_store()
    base_h = build_history(standardize_upload(df)[0])
    d1, *_ = walk_forward(model, base_h, days=14)
    df2 = df.copy()
    last = df2["date"].max()
    df2.loc[df2["date"] == last, "units_sold"] = 9999
    d2, *_ = walk_forward(model, build_history(standardize_upload(df2)[0]), days=14)
    a = d1[d1["date"] == last].sort_values("item")["surplusiq_make"].to_numpy()
    b = d2[d2["date"] == last].sort_values("item")["surplusiq_make"].to_numpy()
    assert np.allclose(a, b)
