import pandas as pd
import streamlit as st

from . import common as C


def render():
    C.style()
    st.markdown('<div class="hero"><h1>SurplusIQ</h1><p>Make the right amount of food each day, '
                'and sell what is left instead of throwing it away.</p></div>', unsafe_allow_html=True)

    adv = C.read_csv_data("fresh_advanced_metrics_final.csv")
    bench = C.read_csv_data("benchmark_all_models_final.csv")
    dm = C.model_metrics()
    cols = st.columns(4)
    cols[0].markdown(C.card("Food supply wasted (US, 2024)", "29%",
                            "70 million tons of surplus food. Source: ReFED 2026 US Food Waste Report"), unsafe_allow_html=True)
    if adv is not None:
        r = adv[adv["model"].str.contains("median + demand recovery", regex=False)].iloc[0]
        cols[1].markdown(C.card("Forecast error vs last week's sales", f"{r['MAE_vs_baseline']:+.0%}",
                                f"Research model, real data, {int(r['rows']):,} test rows"), unsafe_allow_html=True)
    if dm:
        a = dm["accuracy"]["SurplusIQ (median)"]
        cols[2].markdown(C.card("Deployable model, same test", f"{a['MAE_vs_same_day_last_week']:+.0%}",
                                "Uses only a shop's own sales history"), unsafe_allow_html=True)
    if bench is not None:
        cols[3].markdown(C.card("Models compared", f"{bench['model'].nunique()}",
                                f"on {bench['dataset'].nunique()} real datasets"), unsafe_allow_html=True)

    st.markdown("### How it works")
    a, b, c, d = st.columns(4)
    a.markdown("**1. Upload sales**  \nA CSV of daily units sold per item. Optionally what you made and when you sold out.")
    b.markdown("**2. Forecast demand**  \nThe model predicts a range for tomorrow, not one number, using your own weekly pattern.")
    c.markdown("**3. Pick a service level**  \nChoose how much risk of selling out you accept. The tool shows how much will likely be left over.")
    d.markdown("**4. Sell the surplus**  \nLeftovers go on a discounted pickup listing for nearby shoppers.")

    st.markdown("### What makes it different")
    st.markdown(
        "- **It plans for the whole range, not an average.** Making too little loses sales and making too much "
        "wastes food, and the costs are not equal. The model outputs ten demand quantiles so you choose the trade-off.\n"
        "- **It understands sold-out days.** When an item sells out, recorded sales understate demand. Most tools "
        "learn from those numbers and keep under-ordering. SurplusIQ estimates the demand it missed.\n"
        "- **It is tested honestly.** Every result on the *Model performance* page lists what was tested, on what data, "
        "and what could not be tested.")

    st.info("**Prototype status.** The model is trained on a public dataset of Chinese delivery-store produce and "
            "has not yet been validated on Indiana bakery data. Use the *Backtest* page to test it on a real "
            "shop's own history before trusting its numbers.", icon="ℹ️")
