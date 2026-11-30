"""Smoke tests for every page. Run:  python -m pytest tests -q"""
import pathlib
import tempfile

import pytest
from streamlit.testing.v1 import AppTest

ROOT = pathlib.Path(__file__).resolve().parents[1]


def _script(page):
    p = pathlib.Path(tempfile.mkdtemp()) / f"page_{page}.py"
    p.write_text(f"import sys\nsys.path.insert(0, r'{ROOT}')\nfrom app.ui import {page}\n{page}.render()\n")
    return str(p)


@pytest.mark.parametrize("page", ["overview", "forecast", "backtest", "performance", "evidence"])
def test_page_runs_without_errors(page):
    at = AppTest.from_file(_script(page), default_timeout=120).run()
    assert not at.exception, [e.value for e in at.exception]


def test_main_app_starts():
    at = AppTest.from_file(str(ROOT / "app" / "streamlit_app.py"), default_timeout=120).run()
    assert not at.exception


def test_service_level_slider_changes_the_plan():
    totals = {}
    for level in (60, 90):
        at = AppTest.from_file(_script("forecast"), default_timeout=120).run()
        slider = next(s for s in at.slider if "Service level" in s.label)
        slider.set_value(level).run()
        assert not at.exception
        totals[level] = at.session_state["forecast"]["recommended_make"].sum()
    assert totals[90] > totals[60]


def test_marketplace_needs_a_forecast_first():
    at = AppTest.from_file(_script("marketplace"), default_timeout=120).run()
    assert not at.exception and any("Forecast tool first" in i.value for i in at.info)


UPLOAD_SCRIPT = '''
import io, sys
sys.path.insert(0, r"{root}")
import streamlit as st
from app.ui import common as C, forecast
from surplusiq.data import demo_csv_bytes

class FakeUpload(io.BytesIO):
    def __init__(self, data, name):
        super().__init__(data); self.name = name; self.size = len(data)

if "tested" not in st.session_state:
    ok, msg = C.set_history_from_upload(FakeUpload({payload}, "{name}"))
    st.session_state["upload_result"] = (ok, msg)
    st.session_state["tested"] = True
forecast.render()
'''


def _run_upload(payload, name):
    p = pathlib.Path(tempfile.mkdtemp()) / "upload_test.py"
    p.write_text(UPLOAD_SCRIPT.format(root=ROOT, payload=payload, name=name))
    return AppTest.from_file(str(p), default_timeout=120).run()


def test_uploaded_csv_replaces_demo_data_and_forecasts():
    at = _run_upload("demo_csv_bytes(seed=3, days=60, end='2026-11-20')", "my_shop.csv")
    assert not at.exception, [e.value for e in at.exception]
    ok, msg = at.session_state["upload_result"]
    assert ok and "10 items" in msg
    assert at.session_state["source"] == "Uploaded file: my_shop.csv"
    assert len(at.session_state["forecast"]) == 10


def test_bad_upload_shows_a_friendly_error_not_a_crash():
    at = _run_upload("b'foo,bar\\n1,2\\n'", "junk.csv")
    assert not at.exception
    ok, msg = at.session_state["upload_result"]
    assert not ok and "Missing required" in msg
