import streamlit as st

from . import common as C


def _num(x, fmt="{}"):
    return "not collected yet" if x is None else fmt.format(x)


def render():
    C.style()
    st.title("Evidence, data and responsible use")

    st.subheader("What we learned from shops and shoppers")
    ev = C.read_json_data("evidence.json") or {}
    if all(ev.get(k) is None for k in ("stores_interviewed", "survey_responses")):
        st.info("Interview and survey results have not been added yet. Edit **app/data/evidence.json** with your real numbers "
                "and they will appear here. Nothing on this page is invented.")
    a, b, c, d = st.columns(4)
    a.markdown(C.card("Stores interviewed", _num(ev.get("stores_interviewed"))), unsafe_allow_html=True)
    b.markdown(C.card("Confirmed the problem", _num(ev.get("stores_confirmed_problem"))), unsafe_allow_html=True)
    c.markdown(C.card("Survey responses", _num(ev.get("survey_responses"))), unsafe_allow_html=True)
    d.markdown(C.card("Would pay / month", _num(ev.get("willing_to_pay_per_month_usd"), "${}")), unsafe_allow_html=True)
    for f in ev.get("survey_findings", []):
        st.markdown(f"- {f}")
    for q in ev.get("quotes", []):
        st.markdown(f"> {q}")
    if ev.get("notes"):
        st.caption(ev["notes"])

    st.subheader("Data sources and licences")
    st.markdown("""
| Data | Used for | Terms |
|---|---|---|
| FreshRetailNet-50K (Dingdong) | Trains the deployed model; research benchmark | CC BY 4.0, attribution required |
| Favorita grocery sales (Kaggle) | Offline benchmark only. No rows are shown here | Check Kaggle competition rules before any public or commercial use |
| Dominick's Finer Foods (Kilts Center, Univ. of Chicago Booth) | Offline benchmark only. No rows are shown here | Academic use, acknowledgment required |
| ReFED 2026 US Food Waste Report | Problem statistic (70 million tons, 29%, 2024) | Cited, not redistributed |
| Demo bakery | Demonstration | Synthetic, generated in this app |

**Citation.** Wang, Y., Gu, J., Long, L., Li, X., Shen, L., Fu, Z., Zhou, X., and Jiang, X. (2025). *FreshRetailNet-50K: A Stockout-Annotated
Censored Demand Dataset for Latent Demand Recovery and Forecasting in Fresh Retail.* arXiv:2505.16319.
""")

    st.subheader("Privacy and data protection")
    st.markdown("""
- Uploaded files are read into memory for your session only. They are **not written to disk, stored, or shared**, and the app asks for no personal data.
- Sales files should contain item-level totals only. Do not upload customer names, payment details or anything that identifies a person.
- Uploads are limited to 5 MB and 200 items to keep the tool responsive.
""")
    st.subheader("Responsible use of AI")
    st.markdown("""
- **Staff make the final call.** The tool recommends quantities and shows its uncertainty; it never orders, sells or discards anything on its own.
- **Food safety comes first.** Never extend hold times to make a forecast work. Follow your local food code and your shop's own rules for
  how long prepared food may be held and sold.
- **Know when it is unsure.** Items with little history are flagged (*low* or *cold start*). Forecasts more than a day ahead are less accurate.
- **Known risks:** a shop whose demand changes suddenly (new competitor, road closure, weather event) will not be anticipated by a history-based model.
  The model also cannot see shortages caused by a missed bake that was not logged as a sell-out.
- **Fairness and access:** surplus pricing should stay affordable for budget-conscious shoppers; the discount is set by the shop, not by the model.
""")
