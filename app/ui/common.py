"""Shared helpers for every page: paths, cached loaders, styling, the active shop's data."""
import json
import pathlib
import sys

import pandas as pd
import streamlit as st

ROOT = pathlib.Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from surplusiq.data import UploadError, demo_store, standardize_upload  # noqa: E402
from surplusiq.model import SurplusModel  # noqa: E402
from surplusiq.recommend import build_history  # noqa: E402

MODEL_DIR = ROOT / "models" / "surplusiq_v1"
DATA_DIR = ROOT / "app" / "data"
MAX_UPLOAD_MB = 5
BRAND = "SurplusIQ"
GREEN, ORANGE, BLUE, GREY = "#2e8b57", "#e07b39", "#2a6fdb", "#8a8f98"

CSS = """
<style>
.block-container {padding-top: 2rem; max-width: 1180px;}
.hero h1 {font-size: 2.4rem; margin-bottom: .2rem;}
.hero p {font-size: 1.1rem; color: #555;}
.card {border: 1px solid #e3e6ea; border-radius: 12px; padding: 14px 16px; background: #fff; height: 100%;}
.card h4 {margin: 0 0 4px 0; font-size: .85rem; color: #6b7280; font-weight: 600; text-transform: uppercase; letter-spacing: .03em;}
.card .big {font-size: 1.9rem; font-weight: 700; color: #1f2937;}
.card .sub {font-size: .85rem; color: #6b7280;}
.pill {display:inline-block; padding:2px 10px; border-radius:999px; font-size:.75rem; font-weight:600;}
.pill.ok {background:#e6f4ec; color:#1e6b43;} .pill.warn {background:#fff3e0; color:#9a5b13;} .pill.bad {background:#fde8e8; color:#9b1c1c;}
.proto {border:1px dashed #e07b39; background:#fff8f2; border-radius:10px; padding:8px 12px; font-size:.9rem;}
</style>
"""


def style():
    st.markdown(CSS, unsafe_allow_html=True)


def card(title, big, sub=""):
    return f'<div class="card"><h4>{title}</h4><div class="big">{big}</div><div class="sub">{sub}</div></div>'


@st.cache_resource(show_spinner="Loading the forecasting model...")
def load_model():
    return SurplusModel(MODEL_DIR)


@st.cache_data
def read_csv_data(name):
    p = DATA_DIR / name
    return pd.read_csv(p) if p.exists() else None


@st.cache_data
def read_json_data(name):
    p = DATA_DIR / name
    return json.loads(p.read_text()) if p.exists() else None


def model_metrics():
    p = MODEL_DIR / "metrics.json"
    return json.loads(p.read_text()) if p.exists() else None


def model_meta():
    p = MODEL_DIR / "meta.json"
    return json.loads(p.read_text()) if p.exists() else None


@st.cache_data(show_spinner=False)
def _demo_df():
    end = pd.Timestamp.today().normalize() - pd.Timedelta(days=1)
    return demo_store(end=end)


def active_history():
    """The shop's data chosen on the Forecast page (default: the synthetic demo bakery)."""
    if "hist" not in st.session_state:
        df, notes = standardize_upload(_demo_df())
        st.session_state.update(hist=build_history(df), source="Demo bakery (synthetic)", notes=notes, raw=df)
    return st.session_state["hist"], st.session_state["source"], st.session_state.get("notes", [])


def set_history_from_upload(file):
    """Returns (ok, message). Data stays in this browser session's memory only."""
    if file.size > MAX_UPLOAD_MB * 1024 * 1024:
        return False, f"File is larger than {MAX_UPLOAD_MB} MB. Upload a shorter period."
    try:
        raw = pd.read_csv(file)
        df, notes = standardize_upload(raw)
        hist = build_history(df)
    except UploadError as e:
        return False, str(e)
    except Exception as e:  # unreadable file, wrong encoding, etc.
        return False, f"Could not read that file as a CSV ({type(e).__name__}). Check the format with the template."
    st.session_state.update(hist=hist, source=f"Uploaded file: {file.name}", notes=notes, raw=df)
    st.session_state.pop("forecast", None)
    return True, f"Loaded {len(df):,} rows: {len(hist.items)} items, {hist.dates[0].date()} to {hist.dates[-1].date()}."


def use_demo():
    for k in ("hist", "source", "notes", "raw", "forecast"):
        st.session_state.pop(k, None)


def fmt_chance(p):
    if p <= 0.101:
        return "<10%"
    if p >= 0.899:
        return ">90%"
    return f"{p:.0%}"
