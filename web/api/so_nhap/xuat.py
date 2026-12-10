# -*- coding: utf-8 -*-
"""W3 (web): đổi JSON đăng ký `dinhDang` 1 thành Sổ nhập CLB (.xlsx, base64) bằng ĐÚNG mã của kiosk.

Một nguồn sự thật cho định dạng Sổ nhập là `so_nhap.py` (qua `dk2_so_nhap` -> `dang_ky_sang_xep.so_nhap_b64_tu_dk`);
TypeScript không ghi xlsx. Mã động cơ nằm ở ../_dong_co/ (bản sao sinh bởi web/scripts/dong_goi_dong_co.py).
POST {"dinhDang": 1, ...} -> {ok, data: {so_nhap_b64, so_clb, so_hs}, errors} (bất biến 6).
Cổng xác thực quản trị gắn ở L3 (trang xuất của /a/[org]/hoc-ky); hàm này chỉ đổi định dạng, không lưu gì.
"""

import json
import os
import sys
from http.server import BaseHTTPRequestHandler

AQUI = os.path.dirname(os.path.abspath(__file__))
DONG_CO = os.environ.get("W0_DONG_CO_DIR") or os.path.join(AQUI, os.pardir, "_dong_co")
TOI_DA_BYTE = 8 * 1024 * 1024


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
            if not isinstance(body, dict):
                raise ValueError("body")
        except (ValueError, TypeError):
            return self._tra(400, _loi("tep_khong_hop_le", path="request"))
        kq = xuat(body)
        self._tra(200 if kq["ok"] else 400, kq)

    def do_GET(self):
        self._tra(405, _loi("tep_khong_hop_le", path="GET"))
