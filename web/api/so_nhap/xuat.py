# -*- coding: utf-8 -*-
"""W3 (web): đổi JSON đăng ký `dinhDang` 1 thành Sổ nhập CLB (.xlsx, base64) bằng ĐÚNG mã của kiosk.

Một nguồn sự thật cho định dạng Sổ nhập là `so_nhap.py` (qua `dk2_so_nhap` -> `dang_ky_sang_xep.so_nhap_b64_tu_dk`);
TypeScript không ghi xlsx. Mã động cơ nằm ở ../_dong_co/ (bản sao sinh bởi web/scripts/dong_goi_dong_co.py).
POST {"term_id": "<uuid>", "du_lieu": {"dinhDang": 1, ...}} + header `Authorization: Bearer <jwt Supabase>`
  -> {ok, data: {so_nhap_b64, so_clb, so_hs}, errors} (bất biến 6).
L3: CỔNG XÁC THỰC. Trước khi đổi định dạng, hàm hỏi Supabase bằng CHÍNH token của người gọi: `rpc/term_admin(t)` (SQL, SECURITY DEFINER)
chỉ trả true cho school_admin đang active của trường có học kỳ đó (hoặc platform admin). Đóng kín khi lỗi: thiếu cấu hình, token sai,
Supabase không trả lời -> từ chối, không bao giờ cho qua. Địa chỉ Supabase lấy từ biến môi trường, không từ yêu cầu (không SSRF).
C7: ưu tiên Data API của Neon (`NEON_DATA_API_URL`, dạng `https://…/rest/v1`, chỉ https, không anon key), giống `cauHinhTuMoiTruong`
bên TypeScript; token của người gọi là JWT Neon Auth. Chưa có Neon thì dùng Supabase như cũ (gỡ ở C8).
"""

import json
import os
import re
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse

AQUI = os.path.dirname(os.path.abspath(__file__))
DONG_CO = os.environ.get("W0_DONG_CO_DIR") or os.path.join(AQUI, os.pardir, "_dong_co")
TOI_DA_BYTE = 8 * 1024 * 1024
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
JWT = re.compile(r"^[A-Za-z0-9_-]{4,4096}\.[A-Za-z0-9_-]{4,4096}\.[A-Za-z0-9_-]{0,4096}$")
HAN_GIAY = 8


def _loi(code, **params):
    return {"ok": False, "data": None, "errors": [{"code": code, "params": params}]}


def _nap_dong_co():
    """Đặt ../_dong_co lên sys.path (nếu chưa có `api` trong tiến trình, như run.py) và trả (dk2_so_nhap, dang_ky_sang_xep)."""
    goc = os.path.abspath(DONG_CO)
    if "api" not in sys.modules and goc not in sys.path:
        sys.path.insert(0, goc)
    import dang_ky_sang_xep
    import dk2_so_nhap
    return dk2_so_nhap, dang_ky_sang_xep


def dich_xac_thuc(env):
    """(url rpc/term_admin, header thêm) hoặc None. C7: Neon Data API trước (https, kết thúc /rest/v1, không anon key)."""
    neon = (env.get("NEON_DATA_API_URL") or "").rstrip("/")
    p = urlparse(neon)
    if (p.scheme == "https" and p.hostname and not p.username and not p.password and not p.query and not p.fragment
            and re.match(r"^/.+/rest/v1$", p.path or "")):
        return neon + "/rpc/term_admin", {}
    goc = (env.get("SUPABASE_URL") or "").rstrip("/")
    khoa = env.get("SUPABASE_ANON_KEY") or ""
    p = urlparse(goc)
    if not khoa or not ((p.scheme == "https" and p.hostname) or (p.scheme == "http" and p.hostname in ("127.0.0.1", "localhost"))):
        return None
    return goc + "/rest/v1/rpc/term_admin", {"apikey": khoa}


def xac_thuc_admin(term_id, authorization, mo=urllib.request.urlopen):
    """(ma_http, ma_loi | None). Chỉ trả (200, None) khi Neon (hoặc Supabase) xác nhận token là admin của trường của `term_id`."""
    token = authorization[7:].strip() if isinstance(authorization, str) and authorization[:7].lower() == "bearer " else ""
    if not token or not JWT.match(token):
        return 401, "khong_dang_nhap"
    if not isinstance(term_id, str) or not UUID.match(term_id):
        return 400, "tep_khong_hop_le"
    dich = dich_xac_thuc(os.environ)
    if dich is None:
        return 503, "chua_cau_hinh"
    url, them = dich
    req = urllib.request.Request(url, data=json.dumps({"t": term_id}).encode("utf-8"), method="POST",
                                 headers=dict(them, **{"Authorization": "Bearer " + token, "Content-Type": "application/json"}))
    try:
        with mo(req, timeout=HAN_GIAY) as r:
            ket = json.loads(r.read(1024).decode("utf-8"))
    except urllib.error.HTTPError as e:
        return (401, "khong_dang_nhap") if e.code in (401, 403) else (503, "khong_xac_thuc_duoc")
    except (urllib.error.URLError, OSError, ValueError):
        return 503, "khong_xac_thuc_duoc"
    return (200, None) if ket is True else (403, "khong_du_quyen")


def xuat(du_lieu):
    """JSON `dinhDang` 1 -> {ok, data:{so_nhap_b64, so_clb, so_hs}, errors}. Dữ liệu sai: lỗi `dk_khong_xuat_duoc`, không có tệp."""
    dk2, dk_sx = _nap_dong_co()
    try:
        b64 = dk_sx.so_nhap_b64_tu_dk(du_lieu)
    except dk2.LoiBanMau as e:
        return _loi("dk_khong_xuat_duoc", detail="; ".join(e.loi[:3]))
    return {"ok": True, "errors": [], "data": {
        "so_nhap_b64": b64, "so_clb": len(du_lieu["clb"]), "so_hs": len(du_lieu.get("hocSinh") or [])}}


class handler(BaseHTTPRequestHandler):
    def _tra(self, ma, kq):
        than = json.dumps(kq, ensure_ascii=False).encode("utf-8")
        self.send_response(ma)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(than)))
        self.end_headers()
        self.wfile.write(than)

    def do_POST(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > TOI_DA_BYTE:
                return self._tra(413, _loi("tep_khong_hop_le", path="request"))
            body = json.loads(self.rfile.read(n) or b"{}")
            if not isinstance(body, dict) or not isinstance(body.get("du_lieu"), dict):
                raise ValueError("body")
        except (ValueError, TypeError):
            return self._tra(400, _loi("tep_khong_hop_le", path="request"))
        ma, loi = xac_thuc_admin(body.get("term_id"), self.headers.get("Authorization"))
        if loi:
            return self._tra(ma, _loi(loi))
        kq = xuat(body["du_lieu"])
        self._tra(200 if kq["ok"] else 400, kq)

    def do_GET(self):
        self._tra(405, _loi("tep_khong_hop_le", path="GET"))
