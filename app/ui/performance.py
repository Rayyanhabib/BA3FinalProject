import altair as alt
import pandas as pd
import streamlit as st

from . import common as C


def _bench():
    b = C.read_csv_data("benchmark_all_models_final.csv")
    meta = C.read_json_data("benchmark_summary_final.json")
    st.write("Fifteen forecasting methods were compared on three real datasets with one identical protocol: features use "
             "only earlier days, models train on the past and are tested on the last window, and every model is scored on "
             "the same rows.")
    if b is None:
        st.info("Benchmark results not found in app/data.")
        return
    ds = st.selectbox("Dataset", b["dataset"].unique().tolist())
    g = b[b["dataset"] == ds].sort_values("MAE")
    info = next((d for d in (meta or {}).get("datasets", []) if d["dataset"] == ds), None)
    if info:
        st.caption(f"{info['label']}. Test window: {info['test_window']}. {info['test_rows']:,} rows scored. "
                   f"{info['series']:,} series sampled. Run profile: {meta.get('profile')}.")
    chart = alt.Chart(g).mark_bar().encode(
        y=alt.Y("model:N", sort=alt.EncodingSortField("MAE_vs_same_day_last_week"), title=None),
        x=alt.X("MAE_vs_same_day_last_week:Q", title="Error vs 'same day last week' (lower is better)", axis=alt.Axis(format="%")),
        color=alt.Color("family:N", title="Type"), tooltip=["model", "family", alt.Tooltip("MAE:Q", format=".4g"),
                                                           alt.Tooltip("WAPE:Q", format=".3f"), alt.Tooltip("MAE_vs_same_day_last_week:Q", format="+.1%")])
    st.altair_chart(chart.properties(height=420), width="stretch")
    show = g[["rank_by_MAE", "model", "family", "MAE", "WAPE", "MAE_vs_same_day_last_week", "waste_cut_equal_missed"]].rename(columns={
        "rank_by_MAE": "Rank", "model": "Model", "family": "Type", "MAE_vs_same_day_last_week": "vs last week", "waste_cut_equal_missed": "Waste cut*"})
    st.dataframe(show.style.format({"MAE": "{:.4g}", "WAPE": "{:.3f}", "vs last week": "{:+.1%}", "Waste cut*": "{:+.1%}"}), hide_index=True, width="stretch")
    st.caption("*Stylized: compares a model-based production plan with a simulated habit (last week x 1.15) at equal missed sales. "
               "Public data has sales but no production figures. MAE units differ by dataset, so compare models within a dataset only. "
               "The top boosting models are within about 2% of each other, which is too close to rank.")


def _research():
    m = C.read_csv_data("fresh_advanced_metrics_final.csv")
    bt = C.read_csv_data("fresh_advanced_backtest_final.csv")
    st.write("The research model adds **demand recovery** (estimating the demand lost on stocked-out days from hourly data) "
             "and **quantile forecasting** (a range, not one number). Tested on FreshRetailNet-50K's held-out week, all 50,000 series.")
    if m is not None:
        keep = m[~m["model"].str.contains("conformal")].copy()
        st.dataframe(keep[["model", "rows", "MAE", "WAPE", "bias", "MAE_vs_baseline"]].style.format(
            {"MAE": "{:.4f}", "WAPE": "{:.3f}", "bias": "{:+.1%}", "MAE_vs_baseline": "{:+.1%}"}), hide_index=True, width="stretch")
        st.caption("Conformal calibration was tried and did not help on this test, so it is not part of the research model. "
                   "Raw upper quantiles over-cover on uncensored days (for example the 80% quantile covered about 85%), "
                   "which is expected because uncensored days are the easier, lower-demand days.")
    if bt is not None:
        test = st.radio("Test", sorted(bt["test"].unique()), horizontal=True)
        t = bt[bt["test"] == test].copy()
        t["waste_pct"], t["missed_pct"] = t["waste_pct"] * 100, t["missed_pct"] * 100
        chart = alt.Chart(t).mark_line(point=True).encode(
            x=alt.X("missed_pct:Q", title="Missed sales (% of demand)"), y=alt.Y("waste_pct:Q", title="Waste (% of demand)"),
            color=alt.Color("strategy:N", title=None), order="parameter:Q", tooltip=["strategy", "parameter"])
        st.altair_chart(chart.properties(height=380), width="stretch")
        st.caption("Lower-left is better. Test A scores only days when the product never sold out (observed sales are true demand, "
                   "but these are easier days). Test B scores all days using recovered demand as the truth. "
                   "The 'habit' is simulated, not a real store's rule.")


def _deployable():
    mt, meta = C.model_metrics(), C.model_meta()
    if not mt:
        st.info("No deployable-model metrics found. Run src/train_deployable_final.py.")
        return
    st.write("The deployable model is what powers the Forecast tool. It uses only inputs a real shop can supply: its own "
             "daily sales history, a planned discount and a special-day flag. No store IDs, weather or cross-store signals.")
    a = pd.DataFrame(mt["accuracy"]).T.reset_index().rename(columns={"index": "Method", "MAE_vs_same_day_last_week": "vs last week"})
    st.dataframe(a.style.format({"MAE": "{:.4f}", "WAPE": "{:.3f}", "bias": "{:+.1%}", "vs last week": "{:+.1%}"}), hide_index=True, width="stretch")
    q = pd.DataFrame([{"nominal": float(k), "actual": v["coverage"]} for k, v in mt["quantiles"].items()])
    line = alt.Chart(pd.DataFrame({"nominal": [0, 1], "actual": [0, 1]})).mark_line(color=C.GREY, strokeDash=[4, 4]).encode(x="nominal:Q", y="actual:Q")
    pts = alt.Chart(q).mark_line(point=True, color=C.BLUE).encode(x=alt.X("nominal:Q", title="Quantile asked for", axis=alt.Axis(format="%")),
                                                                  y=alt.Y("actual:Q", title="Share of days at or below it", axis=alt.Axis(format="%")))
    st.altair_chart((line + pts).properties(height=300), width="stretch")
    st.caption("Calibration on the held-out week: points on the dashed line mean the forecast ranges are honest.")
    d = mt["decision"]
    if d.get("waste_cut_at_equal_missed") is not None:
        st.write(f"Against a simulated habit (**{d['habit']['rule']}**): **{d['waste_cut_at_equal_missed']:+.0%}** waste at equal missed sales, "
                 f"or **{d['missed_cut_at_equal_waste']:+.0%}** missed sales at equal waste.")
    if meta:
        t = meta["training"]
        st.caption(f"Trained on {t['series']:,} series ({t['train_rows']:,} rows), {t['dataset']}. Test: {mt['test_window']}. "
                   f"{mt['test_rows']:,} rows. Trained {meta['trained_at'][:10]} with LightGBM {meta['versions']['lightgbm']}.")


def _limits():
    st.markdown("""
- **Different market.** The training data is Chinese delivery-store perishables (raw produce, meat, seafood), not US bakery or café food.
  It supports "the method works on perishable demand", not "this is proven for Indiana shops".
- **Distribution shift is real.** On a synthetic count-based bakery with known true demand, the general model's median ran about
  12% low until it was calibrated to the shop's own history. That is why calibration is on by default.
- **Smooth shops gain less.** On six regular synthetic bakeries with known demand, the calibrated model cut waste by about 4% (range -14% to +2%)
  versus a good last-week habit at the same missed sales. The large gains in the research results come from real data with irregular demand.
- **Habit is simulated.** No public dataset records how much a shop made, so "waste" comparisons use a stand-in rule.
- **One test window per dataset**, no hyperparameter tuning, and the benchmark used a sample of the series.
- **Units are normalized** in FreshRetailNet, so only percentages are meaningful.
- **Not yet validated on real pilot stores.** That is the most important next test.
""")


def render():
    C.style()
    st.title("Model performance")
    t1, t2, t3, t4 = st.tabs(["Benchmark: 15 models x 3 datasets", "Research model", "Deployable model", "Limits"])
    with t1:
        _bench()
    with t2:
        _research()
    with t3:
        _deployable()
    with t4:
        _limits()
