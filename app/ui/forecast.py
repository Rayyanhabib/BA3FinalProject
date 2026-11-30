import altair as alt
import numpy as np
import pandas as pd
import streamlit as st

from surplusiq.data import template_csv
from surplusiq.recommend import forecast, prepare

from . import common as C


def _data_source_panel():
    st.subheader("1. Choose the shop's data")
    src = st.radio("Data source", ["Demo bakery (synthetic)", "Upload my sales CSV"], horizontal=True,
                   index=0 if st.session_state.get("source", "Demo").startswith("Demo") else 1,
                   label_visibility="collapsed")
    if src.startswith("Demo"):
        if not st.session_state.get("source", "Demo").startswith("Demo"):
            C.use_demo()
        st.caption("Synthetic data for demonstration only: a college-town bakery with ten items. It is not real.")
    else:
        up = st.file_uploader("Daily sales CSV (columns: date, item, units_sold; optional: made, sold_out, discount, event, price)",
                              type=["csv"])
        st.download_button("Download the CSV template", template_csv(), "surplusiq_template.csv", "text/csv")
        if up is not None and st.session_state.get("source") != f"Uploaded file: {up.name}":
            ok, msg = C.set_history_from_upload(up)
            (st.success if ok else st.error)(msg)
        st.caption("Your file is processed in memory for this session only. It is not saved or shared.")


def render():
    C.style()
    st.title("Forecast tool")
    _data_source_panel()
    hist, source, notes = C.active_history()
    model = C.load_model()
    prepare(model, hist)
    for n in notes:
        st.caption("• " + n)

    st.subheader("2. Set tomorrow's plan")
    last = hist.dates[-1]
    c1, c2, c3 = st.columns([1.1, 1.4, 1.5])
    target = c1.date_input("Forecast date", value=(last + pd.Timedelta(days=1)).date(),
                           min_value=(last + pd.Timedelta(days=1)).date(), max_value=(last + pd.Timedelta(days=7)).date())
    service = c2.slider("Service level (chance of NOT selling out)", 50, 95, 80, step=5,
                        help="80% means you plan to have enough on about 8 days out of 10. Higher means fewer "
                             "stock-outs but more leftovers.") / 100
    disc = c3.slider("Planned discount that day (% off)", 0, 50, 0, step=5)
    c4, c5, c6 = st.columns(3)
    event = c4.checkbox("Special day (game, holiday, campaign)", value=False)
    round_units = c5.checkbox("Round to whole units", value=True)
    calibrate = c6.checkbox("Calibrate to this shop", value=True,
                            help="Adjusts the forecast range using this shop's own recent days. Needs about 6 weeks of data.")
    ahead = (pd.Timestamp(target) - last).days
    if ahead > 1:
        st.warning(f"{ahead} days ahead: accuracy is lower than for tomorrow, because the model was trained for next-day forecasts.")

    fc = forecast(model, hist, target_date=target, service=service, planned_discount=1 - disc / 100,
                  planned_event=float(event), round_units=round_units, calibrate=calibrate)
    if calibrate and not fc.attrs.get("calibrated"):
        st.caption("Not enough history to calibrate to this shop yet; showing the general model.")
    st.session_state["forecast"] = fc

    st.subheader(f"3. Production plan for {pd.Timestamp(target):%A, %B %d}")
    k = st.columns(4)
    k[0].markdown(C.card("Recommended to make", f"{int(fc['recommended_make'].sum()):,}", "units across all items"), unsafe_allow_html=True)
    k[1].markdown(C.card("Expected leftover", f"{fc['expected_leftover'].sum():.0f}", "units to sell as surplus"), unsafe_allow_html=True)
    k[2].markdown(C.card("Last week + 15% (habit)", f"{int(fc['habit_make'].sum()):,}", f"leaves ~{fc['habit_expected_leftover'].sum():.0f} units"), unsafe_allow_html=True)
    low = (fc["confidence"].isin(["low", "cold start"])).sum()
    k[3].markdown(C.card("Items with thin history", f"{low}", "treat these forecasts with care"), unsafe_allow_html=True)

    show = pd.DataFrame({
        "Item": fc["item"], "Typical demand": fc["forecast_median"], "Low (10%)": fc["low_10"], "High (90%)": fc["high_90"],
        "Make": fc["recommended_make"].astype(int), "Expected leftover": fc["expected_leftover"],
        "Chance of selling out": fc["chance_sell_out"].map(C.fmt_chance), "Habit make": fc["habit_make"].astype(int),
        "Habit leftover": fc["habit_expected_leftover"], "Confidence": fc["confidence"], "List as surplus": fc["surplus_to_list"]})
    st.dataframe(show, hide_index=True, width="stretch")
    st.download_button("Download this plan (CSV)", fc.to_csv(index=False), f"surplusiq_plan_{pd.Timestamp(target):%Y%m%d}.csv", "text/csv")
    st.caption("Expected leftover is approximate. It is read from ten demand quantiles, so it can be a little low when "
               "you make far more than typical demand. The model advises; staff make the final call and must follow "
               "food-safety hold times.")

    st.subheader("4. Look at one item")
    item = st.selectbox("Item", fc["item"].tolist())
    s = hist.items.index(item)
    n = min(35, len(hist.dates))
    hist_df = pd.DataFrame({"date": hist.dates[-n:], "sales": hist.sales[s, -n:], "sold_out": hist.sold_out[s, -n:]})
    row = fc[fc["item"] == item].iloc[0]
    tdate = pd.Timestamp(target)
    base = alt.Chart(hist_df).encode(x=alt.X("date:T", title=None))
    line = base.mark_line(color=C.GREY).encode(y=alt.Y("sales:Q", title="Units"))
    pts = base.mark_circle(size=55).encode(y="sales:Q", color=alt.condition("datum.sold_out", alt.value(C.ORANGE), alt.value(C.GREY)),
                                         tooltip=["date:T", "sales:Q", "sold_out:N"])
    fdf = pd.DataFrame({"date": [tdate], "median": [row["forecast_median"]], "low": [row["low_10"]], "high": [row["high_90"]], "make": [row["recommended_make"]]})
    band = alt.Chart(fdf).mark_rule(color=C.GREEN, strokeWidth=6, opacity=.35).encode(x="date:T", y="low:Q", y2="high:Q")
    med = alt.Chart(fdf).mark_point(color=C.GREEN, size=110, filled=True).encode(x="date:T", y="median:Q")
    mk = alt.Chart(fdf).mark_point(color=C.BLUE, shape="diamond", size=130, filled=True).encode(x="date:T", y="make:Q")
    st.altair_chart((line + pts + band + med + mk).properties(height=300), width="stretch")
    st.caption("Grey: recorded sales (orange dots: sold out that day, so demand was higher). Green: forecast range (10%–90%) "
               "and typical demand. Blue diamond: recommended make quantity.")
