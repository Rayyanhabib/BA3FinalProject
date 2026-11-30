import pandas as pd
import streamlit as st

from . import common as C

DEFAULT_PRICE = 4.00


def render():
    C.style()
    st.title("Surplus marketplace (prototype)")
    st.markdown('<div class="proto"><b>Prototype.</b> This page shows what shoppers would see. There are no payments, '
                'no real inventory and no accounts. The listings are generated from the Forecast tool.</div>', unsafe_allow_html=True)
    fc = st.session_state.get("forecast")
    hist, source, _ = C.active_history()
    if fc is None:
        st.info("Open the Forecast tool first to generate tomorrow's plan; listings are built from it.")
        return
    st.caption(f"Source: {source}. Forecast for {pd.Timestamp(fc.attrs['target']):%A, %B %d}.")

    st.subheader("Shop view: set up the listing")
    c1, c2, c3 = st.columns(3)
    off = c1.slider("Surplus discount (% off)", 20, 70, 40, step=5)
    start = c2.time_input("Pickup from", value=pd.Timestamp("17:30").time())
    end = c3.time_input("Pickup until", value=pd.Timestamp("19:00").time())
    listing = fc[fc["surplus_to_list"] >= 1].copy()
    listing["price"] = listing["item"].map(hist.price).fillna(DEFAULT_PRICE)
    listing["deal"] = (listing["price"] * (1 - off / 100)).round(2)
    if listing.empty:
        st.warning("The plan leaves no surplus to list at this service level.")
        return
    rec = float((listing["surplus_to_list"] * listing["deal"]).sum())
    st.markdown(C.card("Expected recovered revenue", f"${rec:,.0f}", f"if all {int(listing['surplus_to_list'].sum())} surplus units sell at {off}% off"),
                unsafe_allow_html=True)
    st.caption("The surplus quantity is the model's expected leftover, rounded down. Actual leftovers vary day to day, "
               "so list the quantity late in the day when the real count is known.")

    st.subheader("Shopper view")
    if "reserved" not in st.session_state:
        st.session_state["reserved"] = {}
    cols = st.columns(3)
    for i, (_, r) in enumerate(listing.iterrows()):
        with cols[i % 3]:
            with st.container(border=True):
                st.markdown(f"**{r['item']}**")
                st.markdown(f"~~${r['price']:.2f}~~  **${r['deal']:.2f}**  ({off}% off)")
                left = int(r["surplus_to_list"]) - st.session_state["reserved"].get(r["item"], 0)
                st.caption(f"{max(left, 0)} available - pickup {start:%I:%M %p} to {end:%I:%M %p}")
                if st.button("Reserve one", key=f"res_{r['item']}", disabled=left <= 0):
                    st.session_state["reserved"][r["item"]] = st.session_state["reserved"].get(r["item"], 0) + 1
                    st.rerun()
    if st.session_state["reserved"]:
        st.success("Reserved (demo only): " + ", ".join(f"{k} x{v}" for k, v in st.session_state["reserved"].items()))
        if st.button("Clear demo reservations"):
            st.session_state["reserved"] = {}
            st.rerun()
