# -*- coding: utf-8 -*-
"""W0 (web): Vercel Python Function chạy ĐỘNG CƠ của kiosk (api.PipelineAPI.run_pipeline).

POST {"dataset": "<khoá trong DU_LIEU_MAU>", "seed": <số nguyên>} -> {ok, data, errors} (bất biến 6).
Không tải tệp lên ở W0: chỉ chạy bộ mẫu đóng gói sẵn (danh sách trắng, không nhận đường dẫn).
Mã động cơ nằm ở ../_dong_co/ (bản sao sinh ra bởi web/scripts/dong_goi_dong_co.py), không viết lại.
Logic ở `chay()` để test gọi thẳng, không qua HTTP.
GL3: cổng HTTP mặc định ĐÓNG (404), vì không cần đăng nhập mà mỗi lần gọi chạy cả động cơ. Chỉ mở khi đo bằng
web/scripts/do_spike.py: đặt biến môi trường `W0_DO_SPIKE=1` trên bản xem trước, không đặt trên bản chính.
"""

import base64
import hashlib
import json
import os
import shutil
import sys
import tempfile
import time
import traceback
import urllib.request
from http.server import BaseHTTPRequestHandler

AQUI = os.path.dirname(os.path.abspath(__file__))
DONG_CO = os.environ.get("W0_DONG_CO_DIR") or os.path.join(AQUI, os.pardir, "_dong_co")
MAU = os.path.join(DONG_CO, "du_lieu_mau")

# Danh sách trắng: khoá -> tên tệp (cùng tập với web/scripts/dong_goi_dong_co.py::DU_LIEU_MAU).
DU_LIEU_MAU = {
    "dqt120": "SO_NHAP_DQT_120HS_HOP_LE.xlsx",
    "dqt800": "SO_NHAP_DQT_800HS_HOP_LE.xlsx",
    "doiche150": "SO_NHAP_DOI_CHE_DO_150HS.xlsx",
}
SEED_TOI_DA = 2 ** 31 - 1


# Mã lỗi: chỉ dùng mã CÓ SẴN trong i18n_errors.py (bất biến 6; W0 không sửa tệp sản phẩm). Mã riêng cho web -> W2.
def _loi(code, **params):
    return {"ok": False, "data": None, "errors": [{"code": code, "params": params}]}


def _nap_dong_co():
    """Đặt ../_dong_co lên sys.path và trả về module `api`. Mã lỗi/chuỗi do i18n_errors giữ."""
    goc = os.path.abspath(DONG_CO)
    # Nếu một `api` đã được nạp trong tiến trình (test chạy chung với bộ kiosk) thì KHÔNG chèn đường dẫn: bản sao sẽ
    # che các module nạp muộn (xuat_pdf...) và làm lệch đường dẫn tài nguyên của bộ test khác. Trên Vercel `api` chưa nạp.
    if "api" not in sys.modules and goc not in sys.path:
        sys.path.insert(0, goc)
    import api as api_mod
    return api_mod


def chay(dataset, seed, thu_muc_tam=None):
    """Chạy MỘT lần: dựng workspace tạm dưới /tmp, nạp Sổ nhập mẫu, run_pipeline(seed).

    Trả {ok, data:{rows, stb, sha256, n_rows, runs_in_history, seconds_import, seconds_solve}, errors}.
    `rows` = match_results theo đúng cột của bộ so trùng khít của kiosk; `stb` = (student_id, stb_number).
    """
    if not isinstance(dataset, str) or dataset not in DU_LIEU_MAU:
        return _loi("tep_khong_hop_le", path=str(dataset)[:40])
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= SEED_TOI_DA:
        return _loi("dk_chot_seed_sai")
    tep = os.path.join(MAU, DU_LIEU_MAU[dataset])
    if not os.path.isfile(tep):
        return _loi("tep_khong_hop_le", path=dataset)
    api_mod = _nap_dong_co()
    tam = tempfile.mkdtemp(prefix="w0_", dir=thu_muc_tam)
    try:
        api = api_mod.PipelineAPI(os.path.join(tam, "app.db"))
        with open(tep, "rb") as f:
            b64 = base64.b64encode(f.read()).decode()
        t0 = time.perf_counter()
        nap = api.import_so_nhap(b64)
        t1 = time.perf_counter()
        if not nap["ok"]:
            return {"ok": False, "data": None, "errors": nap["errors"]}
        kq = api.run_pipeline(seed=seed)
        t2 = time.perf_counter()
        if not kq["ok"]:
            return {"ok": False, "data": None, "errors": kq["errors"]}
        with api._ket_noi_doc() as cur:
            rows = [list(x) for x in cur.execute(
                "SELECT student_id, buoi, club_id, matched_tier, rank_in_student_pref, round_num "
                "FROM match_results ORDER BY student_id, buoi")]
            stb = [list(x) for x in cur.execute(
                "SELECT student_id, stb_number FROM students ORDER BY student_id")]
            n_hist = cur.execute("SELECT COUNT(*) FROM run_history").fetchone()[0]
        kieu = json.dumps({"rows": rows, "stb": stb}, sort_keys=True, separators=(",", ":"))
        return {"ok": True, "errors": [], "data": {
            "dataset": dataset, "seed": seed, "rows": rows, "stb": stb, "n_rows": len(rows),
            "sha256": hashlib.sha256(kieu.encode("utf-8")).hexdigest(), "runs_in_history": n_hist,
            "seconds_import": round(t1 - t0, 3), "seconds_solve": round(t2 - t1, 3)}}
    finally:
        shutil.rmtree(tam, ignore_errors=True)


# C6: báo lỗi BẤT NGỜ của hàm (không phải lỗi nghiệp vụ {ok:false}) sang PostHog Error tracking. Chỉ thư viện chuẩn.
# Chỉ gửi loại lỗi + khung ngăn xếp (tệp, hàm, dòng); KHÔNG gửi thông điệp lỗi hay biến cục bộ (có thể chứa dữ liệu học sinh).
# Không cấu hình (thiếu khoá/máy chủ) hoặc gửi hỏng thì im lặng bỏ qua; không đổi kết quả của động cơ.
def _khung(tb):
    goc = os.path.abspath(os.path.join(AQUI, os.pardir))
    ra = []
    for f in traceback.extract_tb(tb)[-30:]:
        ten = os.path.abspath(f.filename)
        ra.append({"platform": "python", "filename": os.path.relpath(ten, goc) if ten.startswith(goc) else os.path.basename(ten),
                   "function": f.name, "lineno": f.lineno, "in_app": ten.startswith(goc)})
    return ra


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


class _KhongChuyenHuong(urllib.request.HTTPRedirectHandler):
    """AV1 (ASVS 15.3.2): báo lỗi không đi theo chuyển hướng."""

    def redirect_request(self, *a, **k):
        return None


MO = urllib.request.build_opener(_KhongChuyenHuong).open


def bao_loi(loi, env=None, gui=None):
    env = os.environ if env is None else env
    khoa = env.get("NEXT_PUBLIC_POSTHOG_KEY") or ""
    host = (env.get("NEXT_PUBLIC_POSTHOG_HOST") or "").rstrip("/")
    if not (khoa.startswith("phc_") and 24 <= len(khoa) <= 68 and khoa[4:].isalnum() and host.startswith("https://")):
        return False
    su_kien = {"api_key": khoa, "event": "$exception", "distinct_id": "dong-co", "properties": {
        "$process_person_profile": False, "$geoip_disable": True, "environment": env.get("VERCEL_ENV") or "development",
        "nguon": "engine", "$exception_list": [{
            "type": type(loi).__name__, "value": "", "mechanism": {"type": "generic", "handled": False},
            "stacktrace": {"type": "raw", "frames": _khung(loi.__traceback__)}}]}}
    try:
        yc = urllib.request.Request(host + "/i/v0/e/", data=json.dumps(su_kien).encode("utf-8"),
                                    headers={"Content-Type": "application/json"}, method="POST")
        (gui or MO)(yc, timeout=3).close()
        return True
    except Exception:  # noqa: BLE001 - báo lỗi không bao giờ được che lỗi gốc
        return False


class handler(BaseHTTPRequestHandler):
    def _tra(self, ma, kq):
        than = json.dumps(kq, ensure_ascii=False).encode("utf-8")
        self.send_response(ma)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(than)))
        self.end_headers()
        self.wfile.write(than)

    def do_POST(self):
        # Đọc thân TRƯỚC khi trả lời, kể cả khi cổng đóng: đóng kết nối lúc còn dữ liệu chưa đọc thì máy khách có thể mất câu trả lời.
        try:
            tho = self.rfile.read(min(max(int(self.headers.get("Content-Length") or 0), 0), 4096))
        except ValueError:
            tho = None
        if os.environ.get("W0_DO_SPIKE") != "1":
            return self._tra(404, _loi("tep_khong_hop_le", path="POST"))
        try:
            if tho is None:
                raise ValueError("Content-Length")
            body = doc_json(tho or b"{}")
            if not isinstance(body, dict):
                raise ValueError("body")
        except (ValueError, TypeError):
            return self._tra(400, _loi("tep_khong_hop_le", path="request"))
        try:
            kq = chay(body.get("dataset"), body.get("seed", 42))
        except Exception as loi:
            bao_loi(loi)
            raise
        self._tra(200 if kq["ok"] else 400, kq)

    def do_GET(self):
        self._tra(405, _loi("tep_khong_hop_le", path="GET"))
