import altair as alt
import numpy as np
import pandas as pd
import streamlit as st

from surplusiq.recommend import prepare, summarize, tradeoff_curves, waste_at_equal_missed, walk_forward

from . import common as C


@st.cache_data(show_spinner="Replaying the last weeks day by day...")
def _run(_hist, _model, key, days, round_units):
    d, Qc, Q, base = walk_forward(_model, _hist, days=days, service=0.8, round_units=round_units)
    curves = tradeoff_curves(d, _hist, Q, Qc, _model, min(days, _hist.H.shape[1] - 14), round_units)
    return d, curves


def render():
    C.style()
    st.title("Backtest on this shop's data")
    st.write("Replay the last weeks one day at a time. For each day the model sees **only earlier days**, makes its "
             "plan, and the result is compared with what actually sold. This is the test to run on a real shop before "
             "trusting any number from this tool.")
    hist, source, notes = C.active_history()
    model = C.load_model()
    prepare(model, hist)
    st.caption(f"Data: **{source}** ({hist.dates[0].date()} to {hist.dates[-1].date()}, {len(hist.items)} items)")
    max_days = len(hist.dates) - 14
    if max_days < 14:
        st.error("At least four weeks of history are needed for a backtest.")
        return
    days = st.slider("Days to replay", 14, min(56, max_days), min(28, max_days))
    round_units = st.checkbox("Round to whole units", True)
    key = (source, str(hist.dates[-1]), len(hist.items))
    d, curves = _run(hist, model, key, days, round_units)
    used = d[d["usable"]]
    st.caption(f"{len(used):,} item-days scored. Days an item sold out are skipped, because true demand is unknown on them.")

    plans = {"SurplusIQ (general model, 80% service)": "surplusiq_make", "Habit: last week + 15%": "habit_make"}
    if d["surplusiq_make_calibrated"].notna().any():
        plans["SurplusIQ (calibrated to this shop, 80% service)"] = "surplusiq_make_calibrated"
    rows = []
    for name, col in plans.items():
        s = summarize(d, col)
        rows.append({"Plan": name, "Waste (% of demand)": s["waste"], "Missed sales (% of demand)": s["missed"],
                     "Waste (units)": s["waste_units"], "Missed (units)": s["missed_units"]})
    if "your_actual_made" in d:
        dd = d[d["usable"] & d["your_actual_made"].notna()]
        if len(dd):
            w = np.clip(dd["your_actual_made"] - dd["actual_sales"], 0, None).sum() / dd["actual_sales"].sum()
            rows.append({"Plan": "What the shop actually made", "Waste (% of demand)": w, "Missed sales (% of demand)": np.nan,
                         "Waste (units)": float(np.clip(dd["your_actual_made"] - dd["actual_sales"], 0, None).sum()), "Missed (units)": np.nan})
    res = pd.DataFrame(rows)
    st.dataframe(res.style.format({"Waste (% of demand)": "{:.1%}", "Missed sales (% of demand)": "{:.1%}",
                                   "Waste (units)": "{:,.0f}", "Missed (units)": "{:,.0f}"}, na_rep="n/a"),
                 hide_index=True, width="stretch")
    st.caption("Two plans are only comparable at the same level of missed sales: a plan that makes more wastes more but "
               "misses less. The curve below fixes that by sweeping each plan's setting.")

    st.subheader("Waste versus missed sales")
    c = curves.copy()
    c["waste"], c["missed"] = c["waste"] * 100, c["missed"] * 100
    chart = alt.Chart(c).mark_line(point=True).encode(
        x=alt.X("missed:Q", title="Missed sales (% of demand)"), y=alt.Y("waste:Q", title="Waste (% of demand)"),
        color=alt.Color("strategy:N", title=None, scale=alt.Scale(range=[C.BLUE, C.GREEN, C.GREY])),
        order="parameter:Q", tooltip=["strategy", "parameter", alt.Tooltip("waste:Q", format=".1f"), alt.Tooltip("missed:Q", format=".1f")])
    st.altair_chart(chart.properties(height=380), width="stretch")
    st.caption("Lower-left is better. Habit points show buffers from 0% to 60% (the 15% point is the one in the table). "
               "SurplusIQ points show service levels from 50% to 95%.")
    out = []
    for name in ("SurplusIQ (general model)", "SurplusIQ (calibrated to this shop)"):
        v = waste_at_equal_missed(curves, name)
        if v is not None:
            out.append(f"**{name}**: {v:+.0%} waste at the same missed sales as the habit")
    if out:
        st.success("  \n".join(out))
    if source.startswith("Demo"):
        st.warning("This is **synthetic** data with very regular weekly patterns, so any rule works well on it. "
                   "In our checks against known true demand, SurplusIQ beat a good last-week habit by only a few percent here. "
                   "Larger gains appear on real data with irregular demand (see Model performance). Upload a real shop's "
                   "history to see what applies to it.")
    if not hist.sold_out.any():
        st.info("No sold-out information was provided, so recorded sales are treated as true demand. If items sold out, "
                "true demand was higher; add a `sold_out` column for a fairer test.")
