# -*- coding: utf-8 -*-
"""C7: cổng xác thực của web/api/so_nhap/xuat.py hỏi Data API của Neon trước (không mạng thật: `mo` giả bắt Request).

Bảo đảm: có NEON_DATA_API_URL hợp lệ (https, kết thúc /rest/v1) thì gọi `<url>/rpc/term_admin` bằng CHÍNH token của người gọi,
KHÔNG gửi apikey. Địa chỉ Neon sai dạng thì đóng kín. C8: biến Supabase không còn tác dụng (đã gỡ đường dự phòng)."""
import importlib.util
import io
import json
import os
import urllib.error

import pytest

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XUAT_PY = os.path.join(GOC, "web", "api", "so_nhap", "xuat.py")
TERM = "00000000-0000-0000-0000-00000000a003"
TOKEN = "aaaa.bbbb.cccc"
NEON = "https://ep-test-123.apirest.ap-southeast-1.aws.neon.tech/neondb/rest/v1"


@pytest.fixture(scope="module")
def mod():
    spec = importlib.util.spec_from_file_location("c7_xuat_neon", XUAT_PY)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


class _Tra:
    def __init__(self, body):
        self.body = body

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def read(self, n=-1):
        return self.body


def _mo(log, body=b"true", loi=None):
    def mo(req, timeout=None):
        log.append(req)
        if loi is not None:
            raise loi
        return _Tra(body)
    return mo


@pytest.fixture()
def env(monkeypatch):
    for k in ("NEON_DATA_API_URL", "SUPABASE_URL", "SUPABASE_ANON_KEY"):
        monkeypatch.delenv(k, raising=False)
    return monkeypatch


def test_neon_nhan_dung_token_khong_co_apikey(mod, env):
    env.setenv("NEON_DATA_API_URL", NEON + "/")
    log = []
    assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo(log)) == (200, None)
    req = log[0]
    hdr = {k.lower(): v for k, v in req.header_items()}
    assert req.full_url == NEON + "/rpc/term_admin" and req.get_method() == "POST"
    assert hdr["authorization"] == "Bearer " + TOKEN and "apikey" not in hdr
    assert json.loads(req.data) == {"t": TERM}


def test_bien_supabase_khong_con_tac_dung(mod, env):
    env.setenv("SUPABASE_URL", "https://abc.supabase.co")
    env.setenv("SUPABASE_ANON_KEY", "anon-key")
    log = []
    assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo(log)) == (503, "chua_cau_hinh") and log == []
    env.setenv("NEON_DATA_API_URL", NEON)
    mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo(log))
    assert log[0].full_url.startswith("https://ep-test-123.") and "apikey" not in {k.lower() for k, _ in log[0].header_items()}


@pytest.mark.parametrize("sai", ["http://ep.neon.tech/neondb/rest/v1", "https://ep.neon.tech", "https://ep.neon.tech/rest/v1",
                                 "https://u:p@ep.neon.tech/neondb/rest/v1", "https://ep.neon.tech/neondb/rest/v1?x=1",
                                 "ftp://ep.neon.tech/neondb/rest/v1", "https:///neondb/rest/v1"])
def test_dia_chi_neon_sai_dang_khong_dung(mod, env, sai):
    env.setenv("NEON_DATA_API_URL", sai)
    log = []
    assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo(log)) == (503, "chua_cau_hinh") and log == []
    env.setenv("SUPABASE_URL", "https://abc.supabase.co")
    env.setenv("SUPABASE_ANON_KEY", "anon-key")
    assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo(log)) == (503, "chua_cau_hinh") and log == []


def test_neon_tra_false_hoac_401_thi_tu_choi(mod, env):
    env.setenv("NEON_DATA_API_URL", NEON)
    assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo([], b"false")) == (403, "khong_du_quyen")
    het_han = urllib.error.HTTPError(NEON, 401, "Unauthorized", {}, io.BytesIO(b""))
    assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo([], loi=het_han)) == (401, "khong_dang_nhap")
    hong = urllib.error.HTTPError(NEON, 500, "x", {}, io.BytesIO(b""))
    assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo([], loi=hong)) == (503, "khong_xac_thuc_duoc")
    assert mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo([], loi=urllib.error.URLError("x"))) == (503, "khong_xac_thuc_duoc")


def test_pk1_chuyen_bang_chung_buoc_hai_dung_dang(mod, env):
    """PK1: bằng chứng bước hai máy chủ web gắn được chuyển nguyên cho CSDL; chuỗi sai dạng thì bỏ."""
    env.setenv("NEON_DATA_API_URL", NEON)
    log = []
    bc = "A" * 43
    for gia_tri in (bc, None, "ngan", bc + "\n", "x y" * 20):
        mod.xac_thuc_admin(TERM, "Bearer " + TOKEN, mo=_mo(log), buoc_hai=gia_tri)
    gui = [{k.lower(): v for k, v in r.header_items()}.get("x-cm-buoc-hai") for r in log]
    assert gui == [bc, None, None, None, None]
