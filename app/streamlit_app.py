"""SurplusIQ website. Run locally:  streamlit run app/streamlit_app.py"""
import pathlib
import sys

import streamlit as st

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from app.ui import backtest, evidence, forecast, marketplace, overview, performance  # noqa: E402

st.set_page_config(page_title="SurplusIQ", page_icon="🥐", layout="wide")
nav = st.navigation([
    st.Page(overview.render, title="Overview", icon="🏠", url_path="overview", default=True),
    st.Page(forecast.render, title="Forecast tool", icon="📈", url_path="forecast"),
    st.Page(backtest.render, title="Backtest", icon="🔁", url_path="backtest"),
    st.Page(performance.render, title="Model performance", icon="📊", url_path="performance"),
    st.Page(marketplace.render, title="Surplus marketplace", icon="🛍️", url_path="marketplace"),
    st.Page(evidence.render, title="Evidence & responsible use", icon="🧾", url_path="evidence"),
])
st.sidebar.caption("SurplusIQ prototype - BUSA 310")
nav.run()
