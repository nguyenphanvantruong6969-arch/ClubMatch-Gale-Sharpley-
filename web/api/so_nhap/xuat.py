# -*- coding: utf-8 -*-
"""W3 (web): đổi JSON đăng ký `dinhDang` 1 thành Sổ nhập CLB (.xlsx, base64) bằng ĐÚNG mã của kiosk.

Một nguồn sự thật cho định dạng Sổ nhập là `so_nhap.py` (qua `dk2_so_nhap` -> `dang_ky_sang_xep.so_nhap_b64_tu_dk`);
TypeScript không ghi xlsx. Mã động cơ nằm ở ../_dong_co/ (bản sao sinh bởi web/scripts/dong_goi_dong_co.py).
POST {"term_id": "<uuid>", "du_lieu": {"dinhDang": 1, ...}} + header `Authorization: Bearer <jwt Neon Auth>`
  -> {ok, data: {so_nhap_b64, so_clb, so_hs}, errors} (bất biến 6).
L3: CỔNG XÁC THỰC. Trước khi đổi định dạng, hàm hỏi Data API của Neon bằng CHÍNH token của người gọi: `rpc/term_admin(t)`
(SQL, SECURITY DEFINER) chỉ trả true cho school_admin đang active của trường có học kỳ đó (hoặc platform admin). Đóng kín khi lỗi:
thiếu cấu hình, token sai, Neon không trả lời -> từ chối, không bao giờ cho qua. Địa chỉ lấy từ biến môi trường, không từ yêu cầu
(không SSRF).
C7: `NEON_DATA_API_URL` (dạng `https://…/rest/v1`, không anon key), giống `cauHinhTuMoiTruong` bên TypeScript.
C8: gỡ đường dự phòng Supabase. http chỉ nhận cho 127.0.0.1/localhost (máy thử).
"""

import datetime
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
BUOC_HAI = re.compile(r"^[A-Za-z0-9_-]{43}\Z")
HAN_GIAY = 8


def _loi(code, **params):
    return {"ok": False, "data": None, "errors": [{"code": code, "params": params}]}


class _KhongChuyenHuong(urllib.request.HTTPRedirectHandler):
    """AV1 (ASVS 15.3.2): lời gọi mang token không bao giờ đi theo chuyển hướng."""

    def redirect_request(self, *a, **k):
        return None


MO = urllib.request.build_opener(_KhongChuyenHuong).open


def doc_json(tho):
    """AV1 (ASVS 1.5.3): đọc thân JSON chặt như nhau ở mọi hàm Python: khoá lặp, NaN và Infinity đều bị từ chối."""
    def cap(cac):
        d = dict(cac)
        if len(d) != len(cac):
            raise ValueError("khoa_lap")
        return d

    def hang(_):
        raise ValueError("so_khong_hop_le")

    return json.loads(tho, object_pairs_hook=cap, parse_constant=hang)


def _nap_dong_co():
    """Đặt ../_dong_co lên sys.path (nếu chưa có `api` trong tiến trình, như run.py) và trả (dk2_so_nhap, dang_ky_sang_xep)."""
    goc = os.path.abspath(DONG_CO)
    if "api" not in sys.modules and goc not in sys.path:
        sys.path.insert(0, goc)
    import dang_ky_sang_xep
    import dk2_so_nhap
    return dk2_so_nhap, dang_ky_sang_xep


def dich_xac_thuc(env):
    """URL rpc/term_admin của Data API Neon, hoặc None khi địa chỉ thiếu hoặc sai dạng (đóng kín)."""
    neon = (env.get("NEON_DATA_API_URL") or "").rstrip("/")
    p = urlparse(neon)
    giao_thuc = (p.scheme == "https" and p.hostname) or (p.scheme == "http" and p.hostname in ("127.0.0.1", "localhost"))
    if (giao_thuc and not p.username and not p.password and not p.query and not p.fragment
            and re.match(r"^/.+/rest/v1$", p.path or "")):
        return neon + "/rpc/term_admin"
    return None


def xac_thuc_admin(term_id, authorization, mo=MO, buoc_hai=None):
    """(ma_http, ma_loi | None). Chỉ trả (200, None) khi Neon xác nhận token là admin của trường của `term_id`."""
    token = authorization[7:].strip() if isinstance(authorization, str) and authorization[:7].lower() == "bearer " else ""
    if not token or not JWT.match(token):
        return 401, "khong_dang_nhap"
    if not isinstance(term_id, str) or not UUID.match(term_id):
        return 400, "tep_khong_hop_le"
    url = dich_xac_thuc(os.environ)
    if url is None:
        return 503, "chua_cau_hinh"
    tieu_de = {"Authorization": "Bearer " + token, "Content-Type": "application/json"}
    # PK1: bằng chứng bước hai do máy chủ web gắn; chuyển nguyên cho CSDL, chỉ CSDL quyết nó đúng hay không.
    if isinstance(buoc_hai, str) and BUOC_HAI.match(buoc_hai):
        tieu_de["x-cm-buoc-hai"] = buoc_hai
    req = urllib.request.Request(url, data=json.dumps({"t": term_id}).encode("utf-8"), method="POST", headers=tieu_de)
    try:
        with mo(req, timeout=HAN_GIAY) as r:
            ket = json.loads(r.read(1024).decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            return 401, "khong_dang_nhap"
        ghi_loi("/api/so_nhap/xuat", "HTTPError", "loi_kiem_soat")
        return 503, "khong_xac_thuc_duoc"
    except (urllib.error.URLError, OSError, ValueError) as e:
        # Không hỏi được Data API (mạng, TLS, trả lời hỏng): lớp kiểm quyền không chạy được.
        ghi_loi("/api/so_nhap/xuat", type(e).__name__, "loi_kiem_soat")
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


def ghi_loi(noi, ten, loai="loi"):
    """AV1 (ASVS 16.2.4, 16.3.4): một dòng JSON ra log máy chủ; chỉ nơi xảy ra và TÊN lỗi, không thông điệp."""
    luc = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    sys.stderr.write(json.dumps({"loai": loai, "luc": luc, "noi": noi, "ten": ten}) + "\n")


def ghi_tu_choi(duong, ma, kq):
    """AV2 (ASVS 16.3.2, 16.3.3): một dòng cùng dạng với phần Next khi hàm Python từ chối; chỉ mã lỗi, không tham số."""
    su_kien = {401: "phan_quyen", 403: "phan_quyen", 400: "dau_vao_sai", 413: "dau_vao_sai"}.get(ma)
    if su_kien is None:
        return
    code = ((kq.get("errors") or [{}])[0] or {}).get("code") or "loi_chung"
    luc = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    sys.stderr.write(json.dumps({"loai": "bao_mat", "luc": luc, "su_kien": su_kien, "ket_qua": "tu_choi",
                                 "ly_do": code, "duong": duong}) + "\n")


class handler(BaseHTTPRequestHandler):
    DUONG = "/api/so_nhap/xuat"

    def _tra(self, ma, kq):
        ghi_tu_choi(self.DUONG, ma, kq)
        than = json.dumps(kq, ensure_ascii=False).encode("utf-8")
        self.send_response(ma)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(than)))
        self.end_headers()
        self.wfile.write(than)

    def do_POST(self):
        try:
            self._xu_ly()
        except Exception as loi:  # noqa: BLE001 - AV1: bộ bắt cuối; chỉ ghi loại lỗi (thông điệp có thể chứa dữ liệu học sinh)
            ghi_loi("/api/so_nhap/xuat", type(loi).__name__)
            self._tra(500, {"ok": False, "data": None, "errors": [{"code": "loi_chung", "params": {}}]})

    def _xu_ly(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > TOI_DA_BYTE:
                return self._tra(413, _loi("tep_khong_hop_le", path="request"))
            body = doc_json(self.rfile.read(n) or b"{}")
            if not isinstance(body, dict) or not isinstance(body.get("du_lieu"), dict):
                raise ValueError("body")
        except (ValueError, TypeError):
            return self._tra(400, _loi("tep_khong_hop_le", path="request"))
        ma, loi = xac_thuc_admin(body.get("term_id"), self.headers.get("Authorization"),
                                 buoc_hai=self.headers.get("x-cm-buoc-hai"))
        if loi:
            return self._tra(ma, _loi(loi))
        kq = xuat(body["du_lieu"])
        self._tra(200 if kq["ok"] else 400, kq)

    def do_GET(self):
        self._tra(405, _loi("tep_khong_hop_le", path="GET"))
