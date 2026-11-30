"""Reading a shop's sales file safely, and a synthetic demo bakery for demos and tests."""
import io

import numpy as np
import pandas as pd

MAX_ROWS, MAX_ITEMS, MIN_DAYS = 200_000, 200, 14

ALIASES = {
    "date": ["date", "day", "sale_date", "business_date"],
    "item": ["item", "product", "sku", "item_name", "product_name", "name"],
    "units_sold": ["units_sold", "sold", "units", "quantity", "qty", "sales", "units sold"],
    "made": ["made", "produced", "baked", "prepared", "production"],
    "sold_out": ["sold_out", "soldout", "sold out", "ran_out", "stockout"],
    "discount": ["discount", "price_ratio"],
    "discount_pct": ["discount_pct", "percent_off", "pct_off"],
    "event": ["event", "special_day", "promo_day"],
    "price": ["price", "unit_price"],
}
TEMPLATE = (
    "date,item,units_sold,made,sold_out,discount,event,price\n"
    "2026-11-02,Croissant,34,40,0,1.0,0,3.25\n"
    "2026-11-02,Sourdough loaf,18,18,1,1.0,0,7.50\n"
    "2026-11-03,Croissant,29,40,0,1.0,0,3.25\n"
    "2026-11-03,Sourdough loaf,15,18,0,1.0,0,7.50\n"
)


class UploadError(ValueError):
    """Raised with a plain-English message the website shows to the user."""


def template_csv():
    return TEMPLATE


def _truthy(s):
    return s.astype(str).str.strip().str.lower().isin(["1", "true", "yes", "y", "t", "sold out", "soldout"])


def standardize_upload(raw):
    """Validate and normalize an uploaded DataFrame. Returns (clean DataFrame, list of notes)."""
    notes = []
    if raw is None or len(raw) == 0:
        raise UploadError("The file is empty.")
    if len(raw) > MAX_ROWS:
        raise UploadError(f"The file has {len(raw):,} rows; the limit is {MAX_ROWS:,}. Upload a shorter period.")
    df = raw.copy()
    df.columns = [str(c).strip().lower() for c in df.columns]
    rename = {}
    for std, names in ALIASES.items():
        for n in names:
            if n in df.columns and std not in rename.values():
                rename[n] = std
                break
    df = df.rename(columns=rename)
    missing = [c for c in ("date", "item", "units_sold") if c not in df.columns]
    if missing:
        raise UploadError("Missing required column(s): " + ", ".join(missing) +
                          ". Required: date, item, units_sold. Download the template to see the format.")
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    bad = int(df["date"].isna().sum())
    if bad:
        notes.append(f"Dropped {bad} row(s) with an unreadable date.")
    df["item"] = df["item"].astype(str).str.strip()
    df["units_sold"] = pd.to_numeric(df["units_sold"], errors="coerce")
    bad_u = int(df["units_sold"].isna().sum() + (df["units_sold"] < 0).sum())
    if bad_u:
        notes.append(f"Dropped {bad_u} row(s) with missing or negative units_sold.")
    df = df.dropna(subset=["date", "units_sold"])
    df = df[(df["units_sold"] >= 0) & (df["item"] != "")]
    if df["item"].nunique() > MAX_ITEMS:
        raise UploadError(f"More than {MAX_ITEMS} items. Upload your top sellers only.")
    if df["date"].nunique() < MIN_DAYS:
        raise UploadError(f"Only {df['date'].nunique()} distinct days found; at least {MIN_DAYS} are needed "
                          "to learn weekly patterns (28+ is better).")
    if "discount_pct" in df.columns and "discount" not in df.columns:
        df["discount"] = 1 - pd.to_numeric(df["discount_pct"], errors="coerce") / 100.0
    agg = {"units_sold": "sum"}
    if "made" in df.columns:
        df["made"] = pd.to_numeric(df["made"], errors="coerce")
        agg["made"] = "sum"
    if "sold_out" in df.columns:
        df["sold_out"] = _truthy(df["sold_out"])
        agg["sold_out"] = "max"
    if "discount" in df.columns:
        df["discount"] = pd.to_numeric(df["discount"], errors="coerce").clip(0.05, 1.5)
        agg["discount"] = "mean"
    if "event" in df.columns:
        df["event"] = pd.to_numeric(df["event"], errors="coerce").fillna(0).clip(0, 1)
        agg["event"] = "max"
    if "price" in df.columns:
        df["price"] = pd.to_numeric(df["price"], errors="coerce")
        agg["price"] = "mean"
    dup = int(df.duplicated(["date", "item"]).sum())
    if dup:
        notes.append(f"Combined {dup} duplicate date+item row(s) by summing units.")
    df = df.groupby(["date", "item"], as_index=False).agg(agg)
    if "sold_out" not in df.columns:
        notes.append("No sold_out column: sales are treated as true demand. If an item ran out, demand was "
                     "higher than sales, so forecasts may run low. Add a sold_out (0/1) column to fix this.")
    notes.append("Days with no row for an item (while the shop was open) are treated as zero sales.")
    return df, notes


# ----------------------------------------------------------------------------- demo store
DEMO_ITEMS = [   # name, average daily demand, price, kind
    ("Butter croissant", 38, 3.25, "pastry"), ("Sourdough loaf", 16, 7.50, "bread"),
    ("Blueberry muffin", 24, 3.00, "pastry"), ("Cinnamon roll", 20, 3.75, "pastry"),
    ("Everything bagel", 28, 2.50, "bread"), ("Chocolate chip cookie", 30, 2.25, "pastry"),
    ("Ham & cheese sandwich", 22, 8.50, "lunch"), ("Veggie quiche slice", 14, 5.50, "lunch"),
    ("Baguette", 18, 4.00, "bread"), ("Lemon scone", 12, 3.25, "pastry"),
]
_DOW = {"pastry": [0.85, 0.88, 0.92, 1.00, 1.10, 1.40, 1.25], "bread": [0.95, 0.95, 0.98, 1.00, 1.10, 1.20, 1.05],
        "lunch": [1.15, 1.20, 1.15, 1.10, 1.00, 0.55, 0.45]}


def demo_store(seed=7, days=150, end="2026-11-28", with_demand=False):
    """A synthetic college-town bakery with realistic weekly patterns, promotions, event days and
    sold-out days. Fake data for demos and tests only. Includes the shop's simulated production."""
    rng = np.random.RandomState(seed)
    dates = pd.date_range(end=end, periods=days)
    events = set(rng.choice(np.flatnonzero(dates.dayofweek == 5), size=6, replace=False))
    rows = []
    for name, mean, price, kind in DEMO_ITEMS:
        promo = set(rng.choice(days, size=6, replace=False))
        hist_sold = {}
        for t, d in enumerate(dates):
            disc = 0.8 if t in promo else 1.0
            ev = 1 if t in events else 0
            lam = mean * _DOW[kind][d.dayofweek] * (1 + 0.0006 * t) * (1.35 if ev else 1.0) * disc ** -0.9
            demand = rng.poisson(lam * rng.lognormal(0, 0.15))
            ref = hist_sold.get(t - 7)
            made = int(round((ref if ref is not None else mean * 1.1) * 1.15)) + 2   # the shop's habit
            sold = min(demand, made)
            hist_sold[t] = sold
            rows.append((d, name, sold, made, int(demand >= made), disc, ev, price, demand))
    out = pd.DataFrame(rows, columns=["date", "item", "units_sold", "made", "sold_out", "discount", "event",
                                      "price", "true_demand"])
    return out if with_demand else out.drop(columns="true_demand")


def demo_csv_bytes(**kw):
    buf = io.StringIO()
    demo_store(**kw).to_csv(buf, index=False)
    return buf.getvalue().encode()
