"""GL3: `POST /api/engine/run` không cần đăng nhập và chạy cả động cơ, nên mặc định phải đóng."""
import importlib.util
import json
import os
import threading
import urllib.error
import urllib.request
from http.server import HTTPServer

import pytest

RUN_PY = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "web", "api", "engine", "run.py")


@pytest.fixture()
def cong(monkeypatch):
    spec = importlib.util.spec_from_file_location("gl3_run", RUN_PY)
    run = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(run)
    goi = []
    monkeypatch.setattr(run, "chay", lambda d, s: goi.append((d, s)) or {"ok": True, "data": {}, "errors": []})
    monkeypatch.setattr(run.handler, "log_message", lambda *a: None)
    may = HTTPServer(("127.0.0.1", 0), run.handler)
    threading.Thread(target=may.serve_forever, daemon=True).start()
    yield "http://127.0.0.1:%d" % may.server_port, goi
    may.shutdown()
    may.server_close()


def _post(url):
    yc = urllib.request.Request(url, data=json.dumps({"dataset": "dqt800", "seed": 1}).encode(), method="POST")
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(yc, timeout=5) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code


def test_mac_dinh_dong_va_khong_chay_dong_co(cong, monkeypatch):
    monkeypatch.delenv("W0_DO_SPIKE", raising=False)
    url, goi = cong
    assert _post(url) == 404
    assert goi == []


def test_chi_mo_khi_dat_bien_do(cong, monkeypatch):
    monkeypatch.setenv("W0_DO_SPIKE", "1")
    url, goi = cong
    assert _post(url) == 200
    assert goi == [("dqt800", 1)]
