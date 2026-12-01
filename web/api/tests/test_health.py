"""Skeleton tests (issue #6): health check, error format, session cookie and role check."""
import time

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

import deps
from deps import ApiError, require_role


@pytest.fixture(scope="module")
def client():
    import main

    with TestClient(main.app) as c:           # runs the startup that loads the model
        yield c


def test_health_reports_model_loaded(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["model"] == "surplusiq_v1"
    assert body["model_loaded"] is True
    assert body["db"] in ("not_configured", "ok", "error")
    assert body["time"].endswith(("-05:00", "-04:00"))


def test_unknown_path_uses_error_format(client):
    r = client.get("/nope")
    assert r.status_code == 404
    assert r.json()["error"]["code"] == "not_found"


def test_debug_route_is_off_by_default(client, monkeypatch):
    monkeypatch.delenv("ENABLE_DEBUG_ROUTES", raising=False)
    assert client.get("/debug/forecast-demo").status_code == 404


def test_debug_route_runs_the_real_model(client, monkeypatch):
    monkeypatch.setenv("ENABLE_DEBUG_ROUTES", "1")
    r = client.get("/debug/forecast-demo")
    assert r.status_code == 200
    body = r.json()
    assert body["data_label"] == "demo"
    assert len(body["items"]) >= 3
    for it in body["items"]:
        assert it["low_10"] <= it["forecast_median"] <= it["high_90"]
        assert it["recommended_make"] >= 0


def test_every_router_is_registered(client):
    assert "/health" in client.get("/openapi.json").json()["paths"]
    # stubs are empty for now; their prefixes are claimed by later issues
    import main

    prefixes = {r.prefix for r in (main.auth.router, main.forecast.router, main.store.router, main.feed.router,
                                   main.suggestions.router, main.shop.router, main.charity.router,
                                   main.charity.notifications_router, main.reviews.router)}
    assert prefixes == {"/auth", "/forecast", "/store", "/feed", "/suggestions", "/shop", "/charity",
                        "/notifications", "/reviews"}


# ----------------------------------------------------------------------------- session and roles
def _mini_app():
    from main import api_error_handler  # same handler the real app uses

    app = FastAPI()
    app.add_exception_handler(ApiError, api_error_handler)

    @app.get("/store-only")
    def store_only(user=Depends(require_role("store"))):
        return user

    @app.get("/any")
    def any_role(user=Depends(require_role("shopper", "store", "charity"))):
        return user

    return TestClient(app)


def test_role_check():
    c = _mini_app()
    assert c.get("/store-only").status_code == 401                         # no cookie
    c.cookies.set("session", deps.sign_session(7, "shopper"))
    r = c.get("/store-only")
    assert r.status_code == 403 and r.json()["error"]["code"] == "forbidden"
    assert c.get("/any").json() == {"uid": 7, "role": "shopper"}
    c.cookies.set("session", deps.sign_session(9, "store"))
    assert c.get("/store-only").json() == {"uid": 9, "role": "store"}


def test_tampered_or_expired_session_is_rejected(monkeypatch):
    token = deps.sign_session(1, "store")
    payload, mac = token.rsplit(".", 1)
    assert deps.read_session(token) == {"uid": 1, "role": "store"}
    assert deps.read_session(payload + "." + mac[:-2] + "xx") is None
    forged = deps._b64(b'{"uid": 1, "role": "charity", "exp": 9999999999}')       # new payload, old signature
    assert deps.read_session(forged + "." + mac) is None
    assert deps.read_session(None) is None and deps.read_session("garbage") is None
    monkeypatch.setattr(deps, "SESSION_SECONDS", -10)                     # already expired
    assert deps.read_session(deps.sign_session(1, "store")) is None
