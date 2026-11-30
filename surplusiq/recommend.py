"""From a shop's sales history to tomorrow's production plan, plus walk-forward backtests."""
from dataclasses import dataclass

import numpy as np
import pandas as pd

from .features import MIN_OBS_FORECAST, build_features, to_frame
from .model import at_service_level, expected_leftover, sellout_probability


@dataclass
class History:
    items: list
    dates: pd.DatetimeIndex
    sales: np.ndarray        # items x days, recorded sales, NaN when closed / before first sale
    H: np.ndarray            # demand history for the model: sales with sold-out days set to NaN
    sold_out: np.ndarray     # items x days bool
    discount: np.ndarray
    event: np.ndarray
    made: np.ndarray | None
    price: dict
    H_imp: np.ndarray | None = None   # demand history with sold-out days imputed (set by prepare())


def build_history(df):
    """df comes from data.standardize_upload()."""
    dates = pd.date_range(df["date"].min(), df["date"].max())
    order = df.groupby("item")["units_sold"].sum().sort_values(ascending=False).index.tolist()
    S, T = len(order), len(dates)
    si = pd.Index(order).get_indexer(df["item"])
    ti = dates.get_indexer(df["date"])
    sales = np.zeros((S, T))
    sales[si, ti] = df["units_sold"].to_numpy()
    open_day = np.zeros(T, bool)
    open_day[ti] = True
    sales[:, ~open_day] = np.nan                                   # shop closed: unknown, not zero
    first = np.full(S, T)
    np.minimum.at(first, si, ti)
    for s in range(S):
        sales[s, : first[s]] = np.nan                              # before the item existed
    so = np.zeros((S, T), bool)
    if "sold_out" in df.columns:
        so[si, ti] = df["sold_out"].to_numpy(bool)
    disc = np.ones((S, T))
    if "discount" in df.columns:
        d = df["discount"].to_numpy(float)
        disc[si, ti] = np.where(np.isfinite(d), d, 1.0)
    ev = np.zeros((S, T))
    if "event" in df.columns:
        ev[si, ti] = df["event"].to_numpy(float)
    made = None
    if "made" in df.columns:
        made = np.full((S, T), np.nan)
        made[si, ti] = df["made"].to_numpy(float)
    price = {}
    if "price" in df.columns:
        price = df.groupby("item")["price"].mean().dropna().to_dict()
    H = np.where(so, np.nan, sales)
    return History(order, dates, sales, H, so, disc, ev, made, price)


def _cube(model, H, dates, discount, event):
    """Quantile forecasts in raw units for every item and day: (items, days, quantiles)."""
    S, T = H.shape
    f, base = build_features(H, dates.dayofweek.to_numpy(), discount, event)
    rows = np.flatnonzero(np.isfinite(base.reshape(-1)))
    Q = np.full((S * T, len(model.alphas)), np.nan)
    if len(rows):
        Q[rows] = model.predict_ratio(to_frame(f, rows)) * base.reshape(-1)[rows][:, None]
    return Q.reshape(S, T, -1), base


def _upper_mean(q, alphas, floor, n=200):
    """E[demand | demand >= floor] from a quantile curve."""
    grid = np.interp((np.arange(n) + 0.5) / n, alphas, q)
    up = grid[grid >= floor]
    return float(up.mean()) if len(up) else floor * 1.1


def prepare(model, hist):
    """Censoring-aware history. On a sold-out day recorded sales only LOWER-bound demand. Dropping
    those days would bias every item's level downward (they are the busiest days), so each one is
    replaced by the model's expected demand given that demand was at least what sold."""
    if hist.H_imp is not None:
        return hist
    if not hist.sold_out.any():
        hist.H_imp = hist.H
        return hist
    Q, _ = _cube(model, hist.H, hist.dates, hist.discount, hist.event)
    H2 = hist.H.copy()
    for s, t in zip(*np.nonzero(hist.sold_out & np.isfinite(hist.sales))):
        q, floor = Q[s, t], hist.sales[s, t]
        v = _upper_mean(q, model.alphas, floor) if np.isfinite(q).all() else floor * 1.15
        H2[s, t] = max(v, floor)
    hist.H_imp = H2
    return hist


def poisson_quantiles(lam, alphas):
    """Cold-start fallback for items with too little history."""
    lam = max(float(lam), 0.05)
    k = np.arange(0, int(lam + 12 * np.sqrt(lam) + 30))
    logp = -lam + k * np.log(lam) - np.cumsum(np.log(np.maximum(k, 1)))
    cdf = np.cumsum(np.exp(logp))
    return np.array([k[np.searchsorted(cdf, a)] if np.searchsorted(cdf, a) < len(k) else k[-1] for a in alphas], float)


def _confidence(n_obs, cold):
    if cold:
        return "cold start"
    return "high" if n_obs >= 21 else "medium" if n_obs >= 10 else "low"


def forecast(model, hist, target_date=None, service=0.8, planned_discount=1.0, planned_event=0,
             round_units=True, habit_buffer=0.15, shifts=None, calibrate=True):
    """Production plan for one future day (default: the day after the last date in the data)."""
    last = hist.dates[-1]
    target = last + pd.Timedelta(days=1) if target_date is None else pd.Timestamp(target_date)
    ahead = (target - last).days
    if ahead < 1 or ahead > 7:
        raise ValueError("Pick a date between 1 and 7 days after the last day in the data.")
    prepare(model, hist)
    if calibrate and shifts is None:
        shifts = estimate_shifts(model, hist)          # None when the history is too short to calibrate
    S = len(hist.items)
    pad = lambda A, fill: np.hstack([A, np.full((S, ahead), fill)])
    dates = hist.dates.append(pd.date_range(last + pd.Timedelta(days=1), target))
    pd_arr = np.broadcast_to(np.asarray(planned_discount, float), (S,)).copy() if np.ndim(planned_discount) else np.full(S, float(planned_discount))
    pe_arr = np.broadcast_to(np.asarray(planned_event, float), (S,)).copy() if np.ndim(planned_event) else np.full(S, float(planned_event))
    disc, ev = pad(hist.discount, 1.0), pad(hist.event, 0.0)
    disc[:, -1], ev[:, -1] = pd_arr, pe_arr
    H = pad(hist.H_imp, np.nan)
    Q, base = _cube(model, H, dates, disc, ev)
    q = Q[:, -1, :]
    alphas = model.alphas
    window = hist.H_imp[:, -28:]
    n_obs = np.isfinite(window).sum(1)
    cold = ~np.isfinite(q).all(1) | (n_obs < MIN_OBS_FORECAST)
    for s in np.flatnonzero(cold):
        vals = hist.H_imp[s][np.isfinite(hist.H_imp[s])]
        q[s] = poisson_quantiles(vals.mean() if len(vals) else 0.0, alphas)
    if shifts is not None:
        sh = np.array([shifts.get(a, 0.0) for a in alphas])
        q = np.sort(np.clip(q + sh[None, :] * base[:, -1][:, None], 0, None), axis=1)

    svc = at_service_level(q, alphas, service)
    make = np.ceil(svc - 1e-9) if round_units else svc
    # the shop's habit: same day last week (recorded sales) x (1 + buffer)
    ref_idx = hist.dates.get_indexer([target - pd.Timedelta(days=7)])[0]
    lag = hist.sales[:, ref_idx] if ref_idx >= 0 else np.full(S, np.nan)
    ma7 = np.nanmean(hist.sales[:, -7:], axis=1)
    ref = np.where(np.isfinite(lag), lag, ma7)
    habit = np.ceil(np.nan_to_num(ref) * (1 + habit_buffer)) if round_units else np.nan_to_num(ref) * (1 + habit_buffer)
    out = pd.DataFrame({
        "item": hist.items,
        "forecast_median": np.round(at_service_level(q, alphas, 0.5), 1),
        "low_10": np.round(q[:, 0], 1), "high_90": np.round(q[:, -1], 1),
        "recommended_make": make,
        "expected_leftover": np.round(expected_leftover(make, q, alphas), 1),
        "chance_sell_out": sellout_probability(make, q, alphas),
        "habit_make": habit,
        "habit_expected_leftover": np.round(expected_leftover(habit, q, alphas), 1),
        "habit_chance_sell_out": sellout_probability(habit, q, alphas),
        "history_days": n_obs, "confidence": [_confidence(n, c) for n, c in zip(n_obs, cold)],
    })
    out["surplus_to_list"] = np.floor(out["expected_leftover"]).astype(int)
    out.attrs.update(target=target, ahead=ahead, service=service, calibrated=shifts is not None)
    return out


def calibration_shifts(Q, base, actual, mask, alphas, min_obs=80):
    """Store-specific conformal shifts (in demand/base units) from recent walk-forward misses."""
    shifts = {}
    ok = mask & np.isfinite(Q).all(-1) & np.isfinite(base) & np.isfinite(actual)
    if ok.sum() < min_obs:
        return None
    wts = base[ok]
    for i, a in enumerate(alphas):
        e = (actual[ok] - Q[..., i][ok]) / base[ok]
        o = np.argsort(e)
        c = np.cumsum(wts[o]) / wts.sum()
        shifts[a] = float(e[o][min(np.searchsorted(c, a), len(e) - 1)])
    return shifts


def estimate_shifts(model, hist, cal_days=42, end=None, min_obs=150):
    """Calibrate the model to THIS shop. The shifts (in demand/level units) are the quantiles of the
    model's recent misses on the shop's own days, so the 80% quantile covers about 80% of days here.
    Targets use the sold-out-imputed demand so the busiest days are not dropped."""
    prepare(model, hist)
    T = hist.H.shape[1]
    end = T if end is None else end
    lo = max(14, end - cal_days)
    Q, base = _cube(model, hist.H_imp, hist.dates, hist.discount, hist.event)
    sl = slice(lo, end)
    return calibration_shifts(Q[:, sl], base[:, sl], hist.H_imp[:, sl], np.ones(Q[:, sl].shape[:2], bool),
                              model.alphas, min_obs=min_obs)


def _apply_shifts(Q, base, shifts, alphas):
    if shifts is None:
        return Q
    sh = np.array([shifts.get(a, 0.0) for a in alphas])
    return np.sort(np.clip(Q + sh[None, None, :] * base[..., None], 0, None), axis=-1)


def walk_forward(model, hist, days=28, service=0.8, habit_buffer=0.15, round_units=True, cal_days=42):
    """Replay the last `days` days: for each day use only earlier data, make the plan, compare to
    what actually sold. Sold-out days are skipped for waste/missed (true demand is unknown)."""
    prepare(model, hist)
    S, T = hist.H.shape
    days = min(days, T - 14)
    Q, base = _cube(model, hist.H_imp, hist.dates, hist.discount, hist.event)
    lo = T - days
    q = Q[:, lo:, :]
    svc = np.stack([at_service_level(q[s], model.alphas, service) for s in range(S)])
    make = np.ceil(svc - 1e-9) if round_units else svc
    shifts = estimate_shifts(model, hist, cal_days=cal_days, end=lo)      # learned only from days BEFORE the window
    qc = _apply_shifts(Q, base, shifts, model.alphas)[:, lo:, :]
    svc_c = np.stack([at_service_level(qc[s], model.alphas, service) for s in range(S)])
    make_c = np.ceil(svc_c - 1e-9) if round_units else svc_c
    actual = hist.sales[:, lo:]
    lag7 = hist.sales[:, lo - 7: T - 7]
    ma7 = np.stack([pd.Series(hist.sales[s]).shift(1).rolling(7, min_periods=3).mean().to_numpy()[lo:] for s in range(S)])
    ref = np.where(np.isfinite(lag7), lag7, ma7)
    habit = np.ceil(ref * (1 + habit_buffer)) if round_units else ref * (1 + habit_buffer)
    clean = np.isfinite(actual) & ~hist.sold_out[:, lo:] & np.isfinite(make) & np.isfinite(habit)
    d = pd.DataFrame({
        "date": np.tile(hist.dates[lo:], S), "item": np.repeat(hist.items, days),
        "actual_sales": actual.reshape(-1), "sold_out": hist.sold_out[:, lo:].reshape(-1),
        "surplusiq_make": make.reshape(-1), "surplusiq_make_calibrated": make_c.reshape(-1) if shifts else np.nan,
        "habit_make": habit.reshape(-1), "habit_ref": ref.reshape(-1), "usable": clean.reshape(-1)})
    if hist.made is not None:
        d["your_actual_made"] = hist.made[:, lo:].reshape(-1)
    d.attrs["shifts"] = shifts
    return d, _apply_shifts(Q, base, shifts, model.alphas), Q, base


def tradeoff_curves(d, hist, Q, Qc, model, days, round_units=True, services=None, buffers=None):
    """Waste vs missed sales as the service level (SurplusIQ) or the buffer (habit) is swept."""
    S = len(hist.items)
    T = hist.H.shape[1]
    lo = T - days
    act = d["actual_sales"].to_numpy().reshape(S, days)
    ok = d["usable"].to_numpy().reshape(S, days)
    ref = d["habit_ref"].to_numpy().reshape(S, days)
    tot = act[ok].sum()
    services = np.round(np.arange(0.5, 0.951, 0.05), 2) if services is None else services
    buffers = np.round(np.arange(0.0, 0.61, 0.05), 2) if buffers is None else buffers

    def point(make):
        m = np.ceil(make - 1e-9) if round_units else make
        return float(np.clip(m - act, 0, None)[ok].sum() / tot), float(np.clip(act - m, 0, None)[ok].sum() / tot)

    rows = []
    for name, cube in (("SurplusIQ (general model)", Q), ("SurplusIQ (calibrated to this shop)", Qc)):
        if cube is None or (name.startswith("SurplusIQ (cal") and not d.attrs.get("shifts")):
            continue
        for s in services:
            mk = np.stack([at_service_level(cube[i, lo:], model.alphas, s) for i in range(S)])
            w, m = point(mk)
            rows.append((name, float(s), w, m))
    for b in buffers:
        w, m = point(ref * (1 + b))
        rows.append(("Habit: last week x (1 + buffer)", float(b), w, m))
    return pd.DataFrame(rows, columns=["strategy", "parameter", "waste", "missed"])


def waste_at_equal_missed(curves, strategy, habit_buffer=0.15):
    h = curves[(curves["strategy"].str.startswith("Habit")) & (np.isclose(curves["parameter"], habit_buffer))]
    c = curves[curves["strategy"] == strategy]
    if h.empty or c.empty:
        return None
    ok = c[c["missed"] <= h["missed"].iloc[0]]
    return None if ok.empty else float(ok["waste"].min() / h["waste"].iloc[0] - 1)


def summarize(d, make_col, actual_col="actual_sales"):
    u = d[d["usable"]]
    tot = u[actual_col].sum()
    if tot <= 0 or len(u) == 0:
        return dict(waste=np.nan, missed=np.nan, waste_units=0.0, missed_units=0.0, demand=0.0, rows=0)
    w = np.clip(u[make_col] - u[actual_col], 0, None).sum()
    m = np.clip(u[actual_col] - u[make_col], 0, None).sum()
    return dict(waste=w / tot, missed=m / tot, waste_units=float(w), missed_units=float(m), demand=float(tot), rows=int(len(u)))
