# -*- coding: utf-8 -*-
"""W3-L3: cổng xác thực của web/api/so_nhap/xuat.py. Supabase giả (http.server trên 127.0.0.1); không mạng thật.

Bảo đảm: chỉ khi `rpc/term_admin` trả true cho CHÍNH token của người gọi thì mới đổi định dạng; mọi lỗi khác từ chối (đóng kín)."""
import importlib.util
import json
import os
import threading
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XUAT_PY = os.path.join(GOC, "web", "api", "so_nhap", "xuat.py")
MAU = os.path.join(GOC, "web", "tests", "fixtures", "dang_ky_mau.json")
TERM = "00000000-0000-0000-0000-00000000a003"
TOKEN_ADMIN = "aaaa.bbbb.cccc"
TOKEN_HS = "dddd.eeee.ffff"
TOKEN_HONG = "gggg.hhhh.iiii"


@pytest.fixture(scope="module")
def mod():
    spec = importlib.util.spec_from_file_location("w3_xuat_auth", XUAT_PY)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


class _Supabase(BaseHTTPRequestHandler):
    log = []

    def log_message(self, *a):
        pass

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        body = json.loads(self.rfile.read(n) or b"{}")
        _Supabase.log.append((self.path, self.headers.get("Authorization"), self.headers.get("apikey"), body))
        auth = self.headers.get("Authorization")
        if self.path != "/rest/v1/rpc/term_admin" or self.headers.get("apikey") != "anon-key":
            self.send_response(404)
        elif auth == "Bearer " + TOKEN_ADMIN:
            self.send_response(200)
        elif auth == "Bearer " + TOKEN_HS:
            self.send_response(200)
        elif auth == "Bearer " + TOKEN_HONG:
            self.send_response(500)
        else:
            self.send_response(401)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        if self.path == "/rest/v1/rpc/term_admin":
            self.wfile.write(b"true" if auth == "Bearer " + TOKEN_ADMIN and body.get("t") == TERM else b"false")


@pytest.fixture()
def supa(monkeypatch):
    srv = HTTPServer(("127.0.0.1", 0), _Supabase)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    _Supabase.log.clear()
    monkeypatch.delenv("NEON_DATA_API_URL", raising=False)
    monkeypatch.setenv("SUPABASE_URL", "http://127.0.0.1:%d" % srv.server_port)
    monkeypatch.setenv("SUPABASE_ANON_KEY", "anon-key")
    yield srv
    srv.shutdown()


@pytest.fixture()
def api(mod, supa):
    srv = HTTPServer(("127.0.0.1", 0), mod.handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield "http://127.0.0.1:%d/" % srv.server_port
    srv.shutdown()


def _post(url, body, token=None):
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = token
    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), headers=h, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())


@pytest.fixture(scope="module")
def mau():
    with open(MAU, encoding="utf-8") as f:
        return json.load(f)


def test_admin_duoc_xuat_va_supabase_nhan_dung_token_cua_nguoi_goi(api, mau):
    st, kq = _post(api, {"term_id": TERM, "du_lieu": mau}, "Bearer " + TOKEN_ADMIN)
    assert st == 200 and kq["ok"] and kq["data"]["so_hs"] == len(mau["hocSinh"])
    path, auth, key, body = _Supabase.log[-1]
    assert path == "/rest/v1/rpc/term_admin" and auth == "Bearer " + TOKEN_ADMIN and key == "anon-key" and body == {"t": TERM}


def test_khong_co_token_bi_tu_choi_va_khong_goi_supabase(api, mau):
    st, kq = _post(api, {"term_id": TERM, "du_lieu": mau})
    assert st == 401 and kq["errors"][0]["code"] == "khong_dang_nhap" and _Supabase.log == []


@pytest.mark.parametrize("dau", ["Basic abc", "Bearer ", "Bearer khong-phai-jwt", "bearer", "Bearer a.b", "Bearer " + "a" * 5000 + ".b.c"])
def test_token_sai_dang_bi_tu_choi_truoc_khi_goi_supabase(api, mau, dau):
    st, kq = _post(api, {"term_id": TERM, "du_lieu": mau}, dau)
    assert st == 401 and _Supabase.log == []


def test_hoc_sinh_hoac_nguoi_khong_phai_admin_bi_tu_choi(api, mau):
    st, kq = _post(api, {"term_id": TERM, "du_lieu": mau}, "Bearer " + TOKEN_HS)
    assert st == 403 and kq["errors"][0]["code"] == "khong_du_quyen" and kq["data"] is None


def test_admin_nhung_hoc_ky_khac_bi_tu_choi(api, mau):
    st, kq = _post(api, {"term_id": "00000000-0000-0000-0000-00000000a004", "du_lieu": mau}, "Bearer " + TOKEN_ADMIN)
    assert st == 403


def test_token_het_han_supabase_tra_401(api, mau):
    st, kq = _post(api, {"term_id": TERM, "du_lieu": mau}, "Bearer zzzz.yyyy.xxxx")
    assert st == 401 and kq["errors"][0]["code"] == "khong_dang_nhap"


def test_supabase_loi_thi_dong_kin(api, mau):
    st, kq = _post(api, {"term_id": TERM, "du_lieu": mau}, "Bearer " + TOKEN_HONG)
    assert st == 503 and kq["errors"][0]["code"] == "khong_xac_thuc_duoc"


def test_supabase_khong_tra_loi_thi_dong_kin(api, mau, monkeypatch, supa):
    supa.shutdown()
    supa.server_close()
    st, kq = _post(api, {"term_id": TERM, "du_lieu": mau}, "Bearer " + TOKEN_ADMIN)
    assert st == 503 and kq["errors"][0]["code"] == "khong_xac_thuc_duoc"


@pytest.mark.parametrize("thieu", ["SUPABASE_URL", "SUPABASE_ANON_KEY"])
def test_thieu_cau_hinh_thi_dong_kin(api, mau, monkeypatch, thieu):
    monkeypatch.delenv(thieu)
    st, kq = _post(api, {"term_id": TERM, "du_lieu": mau}, "Bearer " + TOKEN_ADMIN)
    assert st == 503 and kq["errors"][0]["code"] == "chua_cau_hinh"


def test_chi_nhan_dia_chi_https_hoac_localhost(mod, monkeypatch):
    monkeypatch.delenv("NEON_DATA_API_URL", raising=False)
    for url in ("http://evil.example.com", "http://127.0.0.1.evil.com", "http://localhost.evil.com", "ftp://x", "file:///etc/passwd", "https://", ""):
        monkeypatch.setenv("SUPABASE_URL", url)
        monkeypatch.setenv("SUPABASE_ANON_KEY", "k")
        assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN_ADMIN)[1] == "chua_cau_hinh", url


def test_term_id_sai_dang(api, mau):
    for t in ("khong-phai-uuid", None, 5, "' or 1=1 --"):
        st, kq = _post(api, {"term_id": t, "du_lieu": mau}, "Bearer " + TOKEN_ADMIN)
        assert st == 400, t


def test_than_yeu_cau_sai(api):
    st, kq = _post(api, {"term_id": TERM}, "Bearer " + TOKEN_ADMIN)
    assert st == 400
    st, kq = _post(api, {"term_id": TERM, "du_lieu": "x"}, "Bearer " + TOKEN_ADMIN)
    assert st == 400


def test_du_lieu_sai_sau_xac_thuc_van_loi_ro_rang(api, mau):
    xau = json.loads(json.dumps(mau))
    xau["hocSinh"][0]["nv"][0]["clb"] = "CLB999"
    st, kq = _post(api, {"term_id": TERM, "du_lieu": xau}, "Bearer " + TOKEN_ADMIN)
    assert st == 400 and kq["errors"][0]["code"] == "dk_khong_xuat_duoc"


def test_get_khong_duoc(api):
    req = urllib.request.Request(api, method="GET")
    with pytest.raises(urllib.error.HTTPError) as e:
        urllib.request.urlopen(req, timeout=10)
    assert e.value.code == 405
