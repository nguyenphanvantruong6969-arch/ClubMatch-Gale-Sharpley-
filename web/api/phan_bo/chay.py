# -*- coding: utf-8 -*-
"""C1 (web): chạy xếp CLB cho một học kỳ trên web bằng ĐÚNG động cơ của kiosk (FA-DAA + Wharton, như "Chốt và xếp").

POST {"term_id": "<uuid>", "seed": <số>, "du_lieu": {"dinhDang": 1, ...}} + `Authorization: Bearer <jwt Neon Auth>`
  -> {ok, data: {rows, stb, ly_do, sha256, run_id, seed}, errors} (bất biến 6).

Một nguồn sự thật: cùng đường với kiosk `dang_ky_sang_xep.dk_chot_va_xep` (JSON đăng ký -> Sổ nhập .xlsx -> bật luật
fa_daa + wharton -> `import_so_nhap` -> `run_pipeline(seed)` trong MỘT giao dịch của động cơ). Không viết lại thuật toán.
Hạt giống (số bốc thăm) do máy chủ khoá cho học kỳ (bảng `term_lottery`), hàm này không tự chọn.
Cổng xác thực dùng lại `xac_thuc_admin` của Sổ nhập (Neon `rpc/term_admin` bằng token của người gọi; đóng kín khi lỗi).
Hàm KHÔNG ghi Neon: route TypeScript ghi kết quả qua hàm chỉ-dịch-vụ `ghi_lan_xep` sau khi kiểm tra lại quyền và hạt giống.
"""

import hashlib
import json
import os
import shutil
import sys
import tempfile
from http.server import BaseHTTPRequestHandler

AQUI = os.path.dirname(os.path.abspath(__file__))
if os.path.join(AQUI, os.pardir, "so_nhap") not in sys.path:
    sys.path.insert(0, os.path.abspath(os.path.join(AQUI, os.pardir, "so_nhap")))
import xuat  # noqa: E402  (cùng thư mục api/, đi kèm qua includeFiles)

TOI_DA_BYTE = 8 * 1024 * 1024
SEED_TOI_DA = 2 ** 31 - 1
LUAT_BAT = ("fa_daa", "wharton")      # như dang_ky_sang_xep.LUAT_BAT


def _loi(code, **params):
    return {"ok": False, "data": None, "errors": [{"code": code, "params": params}]}


def bam_ket_qua(ket_qua):
    """BM4: băm kết quả ẩn danh (danh sách [hs, buổi, CLB, tầng, hạng, vòng] đã sắp)."""
    return hashlib.sha256(json.dumps(ket_qua, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).hexdigest()


def an_danh_dau_vao(du_lieu):
    """BM4: đầu vào động cơ đã ẩn danh + bảng đổi mã. Mã học sinh -> HS00001.. theo ĐÚNG thứ tự sắp của mã gốc (số bốc thăm chỉ phụ
    thuộc tập mã đã sắp và hạt giống, xem generate_stb_lottery), họ tên = mã mới, lớp bỏ (động cơ không dùng lớp để xếp).
    Danh sách học sinh sắp theo mã mới; CLB, buổi, nguyện vọng, điểm, huy chương giữ nguyên."""
    # Chuẩn hoá mã như động cơ đọc (dk2_so_nhap._doc_hs: str(...).strip()) để thứ tự sắp và bảng đổi mã khớp mã động cơ dùng.
    ma = sorted({str(h.get("ma") or "").strip() for h in du_lieu.get("hocSinh") or []})
    rong = max(5, len(str(len(ma))))  # độ rộng cố định để mã mới sắp đúng thứ tự cả khi trên 99 999 em
    doi = {m: "HS%0*d" % (rong, i + 1) for i, m in enumerate(ma)}
    hs = [{"ma": doi[str(h.get("ma") or "").strip()], "hoTen": doi[str(h.get("ma") or "").strip()], "lop": "-",
           "nv": h.get("nv") or []} for h in du_lieu.get("hocSinh") or []]
    hs.sort(key=lambda h: h["ma"])
    an = {"dinhDang": du_lieu.get("dinhDang"), "buoi": du_lieu.get("buoi") or [], "clb": du_lieu.get("clb") or [],
          "hocSinh": hs}
    if du_lieu.get("giuCho"):          # DR1: chỗ giữ đi theo mã ẩn danh; không có thì gói y hệt trước
        an["giuCho"] = [{"clb": g.get("clb"), "hs": doi[str(g.get("hs") or "").strip()]} for g in du_lieu["giuCho"]]
    return an, doi


def ket_qua_an_danh(rows, doi):
    """Dòng kết quả của động cơ [student_id, buổi, CLB, tầng, hạng, vòng] -> cùng dòng với mã ẩn danh, đã sắp.
    Mã không có trong bảng đổi mã: KeyError (không bao giờ để lọt mã gốc vào gói)."""
    return sorted([[doi[str(r[0]).strip()]] + list(r[1:]) for r in rows], key=lambda r: [str(x) for x in r])


def goi_tu_kiem(du_lieu, rows):
    """Gói ẩn danh để ai cũng chạy lại được động cơ (BM4); trang tự kiểm và scripts/tu_kiem_ket_qua.py đọc nó.
    Không đổi được mã của một dòng thì trả None (lần xếp vẫn lưu, chỉ không có gói) thay vì để lộ mã gốc."""
    try:
        an, doi = an_danh_dau_vao(du_lieu)
        kq = ket_qua_an_danh(rows, doi)
    except KeyError:
        return None
    return {"du_lieu": an, "ket_qua": kq, "bam_ket_qua": bam_ket_qua(kq)}


def bang_nhan_buoi(ds_buoi, ma_buoi):
    """DT7: {mã chuẩn của động cơ: nhãn GỐC của trường}, vì động cơ đổi «Chiều thứ Ba» -> `chiều_thứ_ba`, «Thứ Ba» / «T3» -> `thu_3` còn web
    tra theo nhãn gốc. None khi hai buổi trùng mã chuẩn (động cơ sẽ gộp thành một buổi)."""
    goc = {}
    for nhan in ds_buoi or []:
        if goc.setdefault(ma_buoi(nhan), nhan) != nhan:
            return None
    return goc


def mo_va_nap(du_lieu, tam):
    """Mở CSDL tạm trong thư mục `tam`, bật luật như "Chốt và xếp" rồi nạp Sổ nhập. `(api, None)` hoặc `(None, phản hồi lỗi)`."""
    dk2, dk_sx = xuat._nap_dong_co()
    try:
        b64 = dk_sx.so_nhap_b64_tu_dk(du_lieu, trang_tri=False)   # P1: không tô hàng trống, nhanh ~5×
    except dk2.LoiBanMau as e:
        return None, _loi("dk_khong_xuat_duoc", detail="; ".join(e.loi[:3]))
    import api as api_mod
    import cau_hinh_ws as ch
    api = api_mod.PipelineAPI(os.path.join(tam, "app.db"))
    cfg = ch.doc_cau_hinh(api.db_path)
    luat = dict(cfg.get("rules") or {})
    if not all(luat.get(k) for k in LUAT_BAT):
        luat.update({k: True for k in LUAT_BAT})
        ch.ghi_cau_hinh(api.db_path, {**cfg, "rules": luat})
    nap = api.import_so_nhap(b64)
    if not nap["ok"]:
        return None, {"ok": False, "data": None, "errors": nap["errors"]}
    return api, None


def xep(du_lieu, seed, thu_muc_tam=None):
    """JSON `dinhDang` 1 + hạt giống -> kết quả xếp của động cơ kiosk. Không đụng mạng, không đụng Neon."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= SEED_TOI_DA:
        return _loi("dk_chot_seed_sai")
    if not isinstance(du_lieu, dict):
        return _loi("tep_khong_hop_le", path="du_lieu")
    xuat._nap_dong_co()
    import fa_ly_do
    import so_nhap
    nhan_buoi = bang_nhan_buoi(du_lieu.get("buoi"), so_nhap.ma_buoi)
    if nhan_buoi is None:
        return _loi("tep_khong_hop_le", path="buoi")
    ten_clb = {c.get("ma"): c.get("ten") or "" for c in du_lieu.get("clb") or []}
    tam = tempfile.mkdtemp(prefix="c1_", dir=thu_muc_tam)
    try:
        api, loi = mo_va_nap(du_lieu, tam)
        if loi:
            return loi
        kq = api.run_pipeline(seed=seed)
        if not kq["ok"]:
            return {"ok": False, "data": None, "errors": kq["errors"]}
        with api._ket_noi_doc() as cur:
            run_id = cur.execute("SELECT MAX(run_id) FROM run_history").fetchone()[0]
            rows = [list(x) for x in cur.execute(
                "SELECT student_id, buoi, club_id, matched_tier, rank_in_student_pref, round_num "
                "FROM match_results ORDER BY student_id, buoi")]
            stb = [list(x) for x in cur.execute("SELECT student_id, stb_number FROM students ORDER BY student_id")]
            cot = ("buoi", "student_id", "club_id", "rank_in_list", "outcome", "reason", "cut_score", "cut_medal",
                   "cut_stb", "waitlist_pos", "diem_em", "n_hoa", "k_cho")
            ly_do = []
            for x in cur.execute("SELECT %s FROM fa_ly_do WHERE run_id = ? ORDER BY student_id, buoi, rank_in_list, club_id"
                                 % ", ".join(cot), (run_id,)):
                d = dict(zip(cot, x))
                # Câu cho chính học sinh đó (không chứa mã/tên em khác); số bốc thăm (cut_stb) của em khác KHÔNG gửi đi.
                ly_do.append({"student_id": d["student_id"], "buoi": d["buoi"], "club_id": d["club_id"],
                              "rank": d["rank_in_list"], "outcome": d["outcome"], "reason": d["reason"],
                              "waitlist_pos": d["waitlist_pos"], "cut_score": d["cut_score"], "diem_em": d["diem_em"],
                              "n_hoa": d["n_hoa"], "k_cho": d["k_cho"],
                              "cau": fa_ly_do.cau_ly_do(d, ten_clb.get(d["club_id"], ""))})
        kieu = json.dumps({"rows": rows, "stb": stb}, sort_keys=True, separators=(",", ":"))
        return {"ok": True, "errors": [], "data": {
            "seed": seed, "run_id": run_id, "rows": rows, "nhan_buoi": nhan_buoi, "stb": stb, "ly_do": ly_do,
            "sha256": hashlib.sha256(kieu.encode("utf-8")).hexdigest(), "goi_tu_kiem": goi_tu_kiem(du_lieu, rows)}}
    finally:
        shutil.rmtree(tam, ignore_errors=True)


class handler(BaseHTTPRequestHandler):
    DUONG = "/api/phan_bo/chay"

    def _tra(self, ma, kq):
        xuat.ghi_tu_choi(self.DUONG, ma, kq)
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
            xuat.ghi_loi("/api/phan_bo/chay", type(loi).__name__)
            self._tra(500, {"ok": False, "data": None, "errors": [{"code": "loi_chung", "params": {}}]})

    def _xu_ly(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > TOI_DA_BYTE:
                return self._tra(413, _loi("tep_khong_hop_le", path="request"))
            body = xuat.doc_json(self.rfile.read(n) or b"{}")
            if not isinstance(body, dict) or not isinstance(body.get("du_lieu"), dict):
                raise ValueError("body")
        except (ValueError, TypeError):
            return self._tra(400, _loi("tep_khong_hop_le", path="request"))
        ma, loi = xuat.xac_thuc_admin(body.get("term_id"), self.headers.get("Authorization"),
                                      buoc_hai=self.headers.get("x-cm-buoc-hai"))
        if loi:
            return self._tra(ma, _loi(loi))
        kq = xep(body["du_lieu"], body.get("seed"))
        self._tra(200 if kq["ok"] else 400, kq)

    def do_GET(self):
        self._tra(405, _loi("tep_khong_hop_le", path="GET"))
