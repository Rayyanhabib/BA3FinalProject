"""
Feature engineering shared by TRAINING and SERVING.

Both src/train_deployable_final.py and the website call build_features(), so the model
never sees different features in production than it saw in training (no train/serve skew).

Layout: H is an (items x days) matrix of demand history, NaN where unknown (closed day,
sold-out day, no data). Row (s, t) of every feature uses ONLY H[:, :t], so a prediction
for day t cannot see day t or later. Covariates known in advance (planned discount,
special-event flag, weekday) may use day t.
"""
import warnings

import numpy as np
import pandas as pd

ALPHAS = (0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9)
ABS_FLOOR = 0.02            # smallest allowed "typical level" in raw units
MIN_OBS_FORECAST = 7        # fewer observed days than this -> cold-start fallback

FEATURES = [
    "lag1", "lag2", "lag3", "lag7", "lag14",
    "ma3", "ma7", "ma14", "ma28", "std7", "std14",
    "same_dow_mean", "zero_share14", "trend7_28",
    "discount", "discount_lag1", "discount_ma7", "event", "event_lag1", "dow",
]
CAT_FEATURES = ["dow"]


def shift(A, k):
    out = np.full(A.shape, np.nan, dtype="float64")
    if k < A.shape[1]:
        out[:, k:] = A[:, :-k]
    return out


def sroll(A, window, min_periods, stat="mean"):
    """Rolling statistic over days t-window .. t-1 (the current day is excluded)."""
    r = pd.DataFrame(A.T).shift(1).rolling(window, min_periods=min_periods)
    return getattr(r, stat)().to_numpy().T


def _expanding_mean(A):
    return pd.DataFrame(A.T).shift(1).expanding(min_periods=3).mean().to_numpy().T


def build_features(H, dow, discount=None, event=None):
    """Return (features dict of items x days arrays, base level array).

    base is the item's recent typical demand; the model predicts demand / base, which makes
    the target scale-free so one model serves items that sell 3 or 300 units a day.
    """
    H = np.asarray(H, dtype="float64")
    S, T = H.shape
    discount = np.ones_like(H) if discount is None else np.asarray(discount, dtype="float64")
    event = np.zeros_like(H) if event is None else np.asarray(event, dtype="float64")
    f = {}
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", category=RuntimeWarning)
        for k in (1, 2, 3, 7, 14):
            f[f"lag{k}"] = shift(H, k)
        for w, mp in ((3, 2), (7, 3), (14, 5), (28, 7)):
            f[f"ma{w}"] = sroll(H, w, mp)
        f["std7"], f["std14"] = sroll(H, 7, 3, "std"), sroll(H, 14, 5, "std")
        f["same_dow_mean"] = np.nanmean(np.stack([shift(H, k) for k in (7, 14, 21)]), axis=0)
        Z = np.where(np.isfinite(H), (H == 0).astype(float), np.nan)
        f["zero_share14"] = sroll(Z, 14, 5)
        ma_all = _expanding_mean(H)
        have = np.isfinite(f["ma28"]) | np.isfinite(ma_all)
        base = np.where(have, np.fmax(np.fmax(f["ma28"], 0.2 * ma_all), ABS_FLOOR), np.nan)
        f["trend7_28"] = f["ma7"] / base
        f["discount"], f["discount_lag1"] = discount, shift(discount, 1)
        f["discount_ma7"] = sroll(discount, 7, 3)
        f["event"], f["event_lag1"] = event, shift(event, 1)
        f["dow"] = np.tile(np.asarray(dow, dtype="float64"), (S, 1))
    return f, base


def to_frame(f, rows):
    """Select flat (series-major) row indices and return a model-ready DataFrame."""
    X = pd.DataFrame({k: np.asarray(f[k]).reshape(-1)[rows].astype("float32") for k in FEATURES})
    X["dow"] = X["dow"].astype("int8")
    return X
