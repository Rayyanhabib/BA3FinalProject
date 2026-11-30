"""
Train the DEPLOYABLE SurplusIQ model and save it to models/surplusiq_v1/.

Unlike the research benchmark, this model uses only inputs a real shop can supply:
its own daily sales history per item, plus optional planned discount and special-event flag.
It does not use store/product IDs, weather or cross-store signals, so it works on any shop.

Training data: FreshRetailNet-50K (CC BY 4.0), with stocked-out days replaced by recovered
demand (src/demand_recovery_final.py), so the model learns demand, not censored sales.

Run from the repo root with the venv active:
    python src/train_deployable_final.py                       # all series (laptop: tens of minutes)
    python src/train_deployable_final.py --sample-series 8000  # quicker
    python src/train_deployable_final.py --threads 8

The script saves each quantile model as soon as it finishes and skips ones that already exist,
so it can be stopped and restarted (use --overwrite to retrain everything).
When all nine exist it evaluates on the held-out week and writes metrics.json.

Time layout (day 0 = 2024-03-28):  train days 14-82 | early stopping 83-89 | TEST 90-96
"""
import argparse
import json
import pathlib
import platform
import sys
import time
from datetime import datetime, timezone

import lightgbm as lgb
import numpy as np
import pandas as pd

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from surplusiq.features import ABS_FLOOR, ALPHAS, CAT_FEATURES, FEATURES, build_features, to_frame  # noqa: E402
from surplusiq.model import SurplusModel, alpha_file, at_service_level  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from table_io import read_table  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--clean", default="data/processed/fresh_clean.csv")
ap.add_argument("--recovered", default="data/processed/fresh_recovered_final.parquet")
ap.add_argument("--out", default="models/surplusiq_v1")
ap.add_argument("--sample-series", type=int, default=0, help="0 = all 50,000 series")
ap.add_argument("--rounds", type=int, default=500)
ap.add_argument("--rec-weight", type=float, default=0.5, help="training weight of recovered (stocked-out) days")
ap.add_argument("--threads", type=int, default=0)
ap.add_argument("--overwrite", action="store_true")
ap.add_argument("--habit-buffer", type=float, default=0.15)
args = ap.parse_args()
OUT = pathlib.Path(args.out)
OUT.mkdir(parents=True, exist_ok=True)
SEED, T0 = 42, time.time()
log = lambda m: print(f"[{time.time() - T0:5.0f}s] {m}", flush=True)

# ------------------------------------------------------------------ data
clean = read_table(args.clean)
rec = read_table(args.recovered)
for d in (clean, rec):
    d["date"] = pd.to_datetime(d["date"])
keys = ["store_id", "product_id", "date"]
if args.sample_series:
    pick = clean[["store_id", "product_id"]].drop_duplicates().sample(args.sample_series, random_state=SEED)
    clean, rec = clean.merge(pick, on=["store_id", "product_id"]), rec.merge(pick, on=["store_id", "product_id"])
df = clean.merge(rec[keys + ["demand_rec"]], on=keys, how="left").sort_values(keys).reset_index(drop=True)
S, T = df[["store_id", "product_id"]].drop_duplicates().shape[0], df["date"].nunique()
assert len(df) == S * T and T == 97
M = lambda c: df[c].to_numpy("float64").reshape(S, T)
obs, disc = M("sale_amount"), M("discount")
usable = df["usable"].to_numpy().reshape(S, T)
valid = disc > 0
drec = M("demand_rec")
H = np.where(valid & np.isfinite(drec), drec, np.nan)           # recovered demand history
event = np.maximum(M("holiday_flag"), M("activity_flag"))       # "special day / campaign" flag
discount = np.where(valid, disc, np.nan)
dow = pd.DatetimeIndex(df["date"].to_numpy().reshape(S, T)[0]).dayofweek.to_numpy()
f, base = build_features(H, dow, discount, event)
day = np.tile(np.arange(T), S)
Hf, bf = H.reshape(-1), base.reshape(-1)
true_ok = usable.reshape(-1)
log(f"{S:,} series x {T} days; {len(FEATURES)} features")


def rows(lo, hi):
    return np.flatnonzero((day >= lo) & (day <= hi) & np.isfinite(Hf) & np.isfinite(bf))


tr, va = rows(14, 82), rows(83, 89)
te = np.flatnonzero((day >= 90) & (day <= 96) & true_ok & np.isfinite(bf))
Xtr, Xva, Xte = to_frame(f, tr), to_frame(f, va), to_frame(f, te)
w = lambda idx: bf[idx] * np.where(true_ok[idx], 1.0, args.rec_weight)
dtr = lambda: lgb.Dataset(Xtr, Hf[tr] / bf[tr], weight=w(tr), categorical_feature=CAT_FEATURES, free_raw_data=False)
dva = lambda: lgb.Dataset(Xva, Hf[va] / bf[va], weight=w(va), categorical_feature=CAT_FEATURES, free_raw_data=False)
log(f"train rows {len(tr):,}  validation rows {len(va):,}  test rows {len(te):,}")

# ------------------------------------------------------------------ fit (resumable)
best_iters = json.loads((OUT / "best_iters.json").read_text()) if (OUT / "best_iters.json").exists() else {}
for a in ALPHAS:
    path = OUT / alpha_file(a)
    if path.exists() and not args.overwrite:
        log(f"q{int(a * 100)}: already trained, skipping")
        continue
    prm = dict(objective="quantile", alpha=a, learning_rate=0.06, num_leaves=63, min_data_in_leaf=100,
               feature_fraction=0.8, bagging_fraction=0.8, bagging_freq=1, lambda_l2=1.0, max_bin=127,
               verbose=-1, seed=SEED, num_threads=args.threads if args.threads else -1)
    m = lgb.train(prm, dtr(), args.rounds, valid_sets=[dva()], callbacks=[lgb.early_stopping(40, verbose=False)])
    m.save_model(str(path), num_iteration=m.best_iteration)
    best_iters[f"{a:.1f}"] = int(m.best_iteration)
    (OUT / "best_iters.json").write_text(json.dumps(best_iters))
    log(f"q{int(a * 100)}: saved ({m.best_iteration} rounds)")

if not all((OUT / alpha_file(a)).exists() for a in ALPHAS):
    log("not all quantile models exist yet - run the script again to continue")
    sys.exit(0)

# ------------------------------------------------------------------ evaluate on the held-out week
meta = dict(
    version="1.0.0", trained_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
    alphas=list(ALPHAS), features=FEATURES, abs_floor=ABS_FLOOR,
    training=dict(dataset="FreshRetailNet-50K (CC BY 4.0), demand-recovered", series=int(S), train_rows=int(len(tr)),
                  train_days="2024-04-11 to 2024-06-18", early_stopping_days="2024-06-19 to 2024-06-25",
                  test_days="2024-06-26 to 2024-07-02"),
    versions=dict(python=platform.python_version(), lightgbm=lgb.__version__, numpy=np.__version__, pandas=pd.__version__),
    notes="Uses only own-sales history + planned discount + special-day flag. No IDs, weather or cross-store signals.")
(OUT / "meta.json").write_text(json.dumps(meta, indent=2))
model = SurplusModel(OUT)
ratio = model.predict_ratio(Xte)
Q = ratio * bf[te][:, None]
y = obs.reshape(-1)[te]

# baselines a manager could compute by hand, on the same uncensored rows
Hobs = np.where(valid & usable, obs, np.nan)
fo, bo = build_features(Hobs, dow, discount, event)
fill = lambda *arrs: np.select([np.isfinite(a) for a in arrs], arrs, default=np.nan)
g = lambda k: fo[k].reshape(-1)[te]
base_lag7 = fill(g("lag7"), g("ma7"), g("ma28"))
base_ma7 = fill(g("ma7"), g("ma28"))
ok = np.isfinite(base_lag7) & np.isfinite(base_ma7) & np.isfinite(Q).all(1)
y, Q, base_lag7, base_ma7 = y[ok], Q[ok], base_lag7[ok], base_ma7[ok]
med = Q[:, ALPHAS.index(0.5)]
met = lambda p: dict(MAE=float(np.abs(y - p).mean()), WAPE=float(np.abs(y - p).sum() / y.sum()),
                     bias=float(p.sum() / y.sum() - 1))
acc = {"Same day last week": met(base_lag7), "7-day moving average": met(base_ma7), "SurplusIQ (median)": met(med)}
for k, v in acc.items():
    v["MAE_vs_same_day_last_week"] = v["MAE"] / acc["Same day last week"]["MAE"] - 1
quant = {}
for i, a in enumerate(ALPHAS):
    d = y - Q[:, i]
    quant[f"{a:.1f}"] = dict(coverage=float(np.mean(y <= Q[:, i])),
                             pinball=float(np.mean(np.maximum(a * d, (a - 1) * d))))

tot = y.sum()
outc = lambda made: (float(np.clip(made - y, 0, None).sum() / tot), float(np.clip(y - made, 0, None).sum() / tot))
hw, hm = outc(base_lag7 * (1 + args.habit_buffer))
frontier = []
for s in np.round(np.arange(0.5, 0.905, 0.05), 2):
    w_, m_ = outc(at_service_level(Q, ALPHAS, s))
    frontier.append(dict(service_level=float(s), waste=w_, missed=m_))
same_missed = [p for p in frontier if p["missed"] <= hm]
same_waste = [p for p in frontier if p["waste"] <= hw]
decision = dict(habit=dict(rule=f"same day last week x {1 + args.habit_buffer:.2f}", waste=hw, missed=hm),
                frontier=frontier,
                waste_cut_at_equal_missed=(min(p["waste"] for p in same_missed) / hw - 1) if same_missed else None,
                missed_cut_at_equal_waste=(min(p["missed"] for p in same_waste) / hm - 1) if same_waste else None)
metrics = dict(test_rows=int(ok.sum()), test_window="2024-06-26 to 2024-07-02, uncensored days only",
               accuracy=acc, quantiles=quant, decision=decision,
               caveats=["Units are normalized; read percentages, not absolute numbers.",
                        "Habit is simulated (no production data in the public set).",
                        "Trained on Chinese delivery-store perishables; validate on local data before relying on it."])
(OUT / "metrics.json").write_text(json.dumps(metrics, indent=2))
log("evaluation saved to metrics.json")
print(json.dumps({k: metrics[k] for k in ("test_rows", "accuracy")}, indent=2))
print("habit:", decision["habit"], "\nwaste cut at equal missed:", decision["waste_cut_at_equal_missed"],
      " missed cut at equal waste:", decision["missed_cut_at_equal_waste"])
