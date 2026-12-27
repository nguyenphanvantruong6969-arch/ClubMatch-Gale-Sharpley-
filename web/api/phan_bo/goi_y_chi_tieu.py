# -*- coding: utf-8 -*-
"""CT2 (web): "Gợi ý chỉ tiêu" cho kỳ sau, tính từ lần xếp ĐÃ CÔNG BỐ. Chỉ đọc, không ghi gì vào Neon.

POST {"term_id", "seed", "du_lieu", "ket_qua", "buoc"?} + `Authorization: Bearer <jwt Neon Auth>` -> {ok, data, errors}.
`du_lieu` + `ket_qua` là gói tự kiểm ẨN DANH của lần xếp (BM4): không có tên, lớp hay mã thật của học sinh.

Luật đề xuất là của kiosk (`chi_tieu_ct1`, CT1): giữ nguyên tổng chỗ từng buổi, mỗi CLB đổi tối đa 20 %. Khác kiosk ở hai điểm:
  * CT1 từ chối chế độ huy chương vì đường "chạy thử" của nó không hỗ trợ; ở đây mỗi bước được xếp lại bằng CHÍNH
    `run_pipeline` (FA-DAA + huy chương, cùng hạt giống) trên CSDL tạm, chỉ đổi số chỗ;
  * nhu cầu chỉ đếm nguyện vọng ĐỦ ĐIỀU KIỆN: em không có điểm hoặc dưới điểm sàn của CLB Tuyển chọn thì thêm chỗ cũng không vào được.
Thứ hạng nguyện vọng chỉ dùng để ĐẾM nhu cầu, không đi vào ưu tiên của học sinh nào (bất biến 2).
"""

import os
import shutil
import sqlite3
import sys
import tempfile
import time
from http.server import BaseHTTPRequestHandler

AQUI = os.path.dirname(os.path.abspath(__file__))
if AQUI not in sys.path:
    sys.path.insert(0, AQUI)
import chay  # noqa: E402  (cùng thư mục, đi kèm qua includeFiles; tự nạp `xuat`)

HAN_BUOC_GIAY = 35       # hết hạn này thì thôi xếp riêng từng bước còn lại (hàm Vercel tối đa 60 giây)
_loi = chay._loi


def _la_so(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def doc_clb(du_lieu):
    """{mã: {ten, buoi, loai, cap, loai_tru, reserve_capacity, diem_san}} theo dạng `chi_tieu_ct1` đọc."""
    return {c["ma"]: {"ten": c.get("ten") or c["ma"], "buoi": c.get("buoi"), "loai": c.get("loai"),
                      "cap": c.get("chiTieu") or 0, "loai_tru": c.get("loai") == "Tự do", "reserve_capacity": 0,
                      "diem_san": c.get("diemSan")}
            for c in du_lieu.get("clb") or []}


def doc_nguyen_vong(du_lieu, clubs):
    """`(tất cả, đủ điều kiện, {mã CLB: số em không đủ điều kiện})`; hai cái đầu là {(em, buổi): [mã CLB theo thứ tự]}."""
    from fa_daa import dat_diem_san
    tat_ca, du, khong_dat = {}, {}, {}
    for h in du_lieu.get("hocSinh") or []:
        for v in h.get("nv") or []:
            c = clubs.get(v.get("clb"))
            if c is None:
                continue
            khoa = (h["ma"], c["buoi"])
            tat_ca.setdefault(khoa, []).append(v["clb"])
            if c["loai"] == "Tuyển chọn":
                diem = v.get("diem") if v.get("thi") else None
                if not _la_so(diem) or not dat_diem_san(diem, c["diem_san"] or 0):
                    khong_dat[v["clb"]] = khong_dat.get(v["clb"], 0) + 1
                    continue
            du.setdefault(khoa, []).append(v["clb"])
    return tat_ca, du, khong_dat


def so_giu_cho(du_lieu, clubs):
    """DR1: {mã CLB: số em được giữ chỗ VÀ đang xin CLB đó} (CLB Tuyển chọn: chỉ em có điểm, như Sổ nhập). Xếp lại với số chỗ
    thấp hơn số này thì động cơ dừng (`fa_giu_cho_vuot_suc_chua`)."""
    xin = {(h["ma"], v.get("clb")) for h in du_lieu.get("hocSinh") or [] for v in h.get("nv") or []
           if (clubs.get(v.get("clb")) or {}).get("loai") != "Tuyển chọn" or (v.get("thi") and _la_so(v.get("diem")))}
    dem = {}
    for clb, hs in {(g.get("clb"), g.get("hs")) for g in du_lieu.get("giuCho") or []}:
        if (hs, clb) in xin:
            dem[clb] = dem.get(clb, 0) + 1
    return dem


def _gan(rows, clubs):
    """Dòng kết quả -> {(em, buổi): mã CLB}. Buổi lấy theo CLB (động cơ chuẩn hoá nhãn buổi); em chưa có CLB thì không có khoá."""
    return {(r[0], clubs[r[2]]["buoi"]): r[2] for r in rows if r[2] is not None}


def thong_ke(prefs, gan):
    """`{tong, nv1, ngoai}`: lượt (em × buổi) có nguyện vọng, lượt vào nguyện vọng 1, lượt không vào CLB nào trong danh sách."""
    from chi_tieu_ct1 import hang_ket_qua
    h = hang_ket_qua(prefs, gan)
    return {"tong": len(h), "nv1": sum(1 for v in h.values() if v == 1),
            "ngoai": sum(1 for k, v in h.items() if v == len(prefs[k]) + 1)}, h


def doi_cho(prefs, truoc, sau, h_truoc, h_sau):
    """Các lượt đổi hạng giữa hai lần xếp, GỘP theo (CLB trước, CLB sau, hạng): không có mã học sinh nào.
    CLB `None` = không vào CLB nào trong danh sách nguyện vọng (chưa có CLB, hoặc được đưa vào CLB Tự do ngoài danh sách)."""
    dem = {}
    for x, a in h_truoc.items():
        b = h_sau[x]
        if a == b:
            continue
        ngoai = len(prefs[x]) + 1
        khoa = (None if a == ngoai else truoc.get(x), None if b == ngoai else sau.get(x),
                None if a == ngoai else a, None if b == ngoai else b,
                "vao" if a == ngoai else "ra" if b == ngoai else "len" if b < a else "xuong")
        dem[khoa] = dem.get(khoa, 0) + 1
    thu_tu = {"vao": 0, "len": 1, "xuong": 2, "ra": 3}
    return [dict(zip(("tu", "den", "nv_truoc", "nv_sau", "huong", "n"), k + (n,)))
            for k, n in sorted(dem.items(), key=lambda d: (thu_tu[d[0][4]], -d[1], str(d[0])))]


def goi_y(du_lieu, seed, ket_qua=None, buoc_tu_chon=None, thu_muc_tam=None, dong_ho=time.monotonic):
    """Đề xuất + kết quả xếp lại. `buoc_tu_chon` [{tu, den, k}] thay đề xuất bằng thay đổi người dùng muốn thử."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= chay.SEED_TOI_DA:
        return _loi("dk_chot_seed_sai")
    if not isinstance(du_lieu, dict):
        return _loi("tep_khong_hop_le", path="du_lieu")
    chay.xuat._nap_dong_co()
    import chi_tieu_ct1 as ct
    bat_dau = dong_ho()
    tam = tempfile.mkdtemp(prefix="ct2_", dir=thu_muc_tam)
    try:
        api, loi = chay.mo_va_nap(du_lieu, tam)
        if loi:
            return loi
        clubs = doc_clb(du_lieu)
        prefs, prefs_du, khong_dat = doc_nguyen_vong(du_lieu, clubs)
        cap0 = {c: v["cap"] for c, v in clubs.items()}
        for c, n in so_giu_cho(du_lieu, clubs).items():     # DR1: sàn chỗ giữ của `chi_tieu_ct1`
            clubs[c]["reserve_capacity"] = min(n, cap0[c])

        def xep(cap):
            """Xếp lại cả trường với số chỗ `cap`: ({(em, buổi): CLB}, dòng) hoặc ném _LoiXep."""
            with sqlite3.connect(api.db_path) as c:
                c.executemany("UPDATE clubs SET capacity = ? WHERE club_id = ?",
                              [(n, m) for m, n in cap.items() if not clubs[m]["loai_tru"]])
            c.close()
            kq = api.run_pipeline(seed=seed)
            if not kq["ok"]:
                raise _LoiXep(kq["errors"])
            with api._ket_noi_doc() as cur:
                rows = [list(x) for x in cur.execute(
                    "SELECT student_id, buoi, club_id, matched_tier, rank_in_student_pref, round_num "
                    "FROM match_results ORDER BY student_id, buoi")]
            return _gan(rows, clubs), rows

        try:
            gan0, rows0 = xep(cap0)
            chi_so = ct.chi_so_clb_ct1(clubs, prefs_du, gan0)
            # "Đã nhận" đếm mọi em, kể cả em được đưa vào CLB Tự do ngoài danh sách nguyện vọng.
            if buoc_tu_chon is None:
                buoc = ct.ghep_buoc_chuyen(chi_so, ct.khuyen_nghi_chi_tieu(chi_so))
            else:
                buoc, sai = ct.kiem_buoc_tu_chon(buoc_tu_chon, clubs)
                if sai:
                    return _loi(sai["code"], **sai["params"])
            cap_moi = dict(cap0)
            for a, b, k in buoc:
                cap_moi[a] -= k
                cap_moi[b] += k
            truoc, h0 = thong_ke(prefs, gan0)
            gan_cuoi = xep(cap_moi)[0] if buoc else gan0
            sau, h1 = thong_ke(prefs, gan_cuoi)
            ds, cap, tk, h, gan = [], dict(cap0), truoc, h0, gan0
            # Lượt đang ở ngoài danh sách nguyện vọng -> bước đầu tiên từ đó lượt ấy vào được đến hết (0: không rõ bước nào).
            vao_o, thieu_buoc = {}, False
            for stt, (a, b, k) in enumerate(buoc, 1):
                cap[a] -= k
                cap[b] += k
                dong = {"stt": stt, "tu": a, "den": b, "k": k, "tu_con": cap[a], "den_con": cap[b], "ket_qua": None,
                        "ly_do": {"tu_trong": chi_so[a]["trong"], "tu_nv1": chi_so[a]["nv1"], "den_chua_dap": chi_so[b]["chua_dap"]}}
                cuoi = stt == len(buoc)
                if cuoi or dong_ho() - bat_dau < HAN_BUOC_GIAY:
                    gan2 = gan_cuoi if cuoi else xep(cap)[0]
                    tk2, h2 = thong_ke(prefs, gan2)
                    if tk is not None:            # bước liền trước đã xếp riêng: so được với nó
                        dong["ket_qua"] = {"nv1_doi": tk2["nv1"] - tk["nv1"], "ngoai_doi": tk2["ngoai"] - tk["ngoai"],
                                           "so_len": sum(1 for x in h2 if h2[x] < h[x]),
                                           "so_xuong": sum(1 for x in h2 if h2[x] > h[x]),
                                           "nv1": tk2["nv1"], "ngoai": tk2["ngoai"], "doi": doi_cho(prefs, gan, gan2, h, h2)}
                    for x, v in h0.items():
                        if v == len(prefs[x]) + 1:
                            if h2[x] == v:
                                vao_o.pop(x, None)
                            else:
                                vao_o.setdefault(x, 0 if thieu_buoc else stt)
                    tk, h, gan = tk2, h2, gan2
                else:
                    tk, thieu_buoc = None, True
                ds.append(dong)
        except _LoiXep as e:
            return {"ok": False, "data": None, "errors": e.loi}
        khop = None
        if isinstance(ket_qua, list):
            khop = sorted(map(repr, rows0)) == sorted(repr(list(r)) for r in ket_qua)
        return {"ok": True, "errors": [], "data": {
            "che_do": "de_xuat" if buoc_tu_chon is None else "tu_chon", "khop": khop,
            "clb": [{"ma": m, "ten": v["ten"], "buoi": v["buoi"], "tu_do": v["loai_tru"], "cho": cap0[m],
                     "cho_moi": cap_moi[m], "nv1": chi_so[m]["nv1"], "chua_dap": chi_so[m]["chua_dap"],
                     "khong_dat": khong_dat.get(m, 0), "da_nhan": chi_so[m]["da_nhan"], "trong": chi_so[m]["trong"]}
                    for m, v in clubs.items()],
            "so_buoi": len({b for _s, b in prefs}) or 1, "buoc": ds, "truoc": truoc, "sau": sau,
            "o_ngoai": sorted(vao_o.values()) + [None] * (truoc["ngoai"] - len(vao_o)),
            "so_tot_hon": sum(1 for x in h1 if h1[x] < h0[x]), "so_kem_hon": sum(1 for x in h1 if h1[x] > h0[x])}}
    finally:
        shutil.rmtree(tam, ignore_errors=True)


class _LoiXep(Exception):
    def __init__(self, loi):
        super().__init__(str(loi))
        self.loi = loi


class handler(BaseHTTPRequestHandler):
    DUONG = "/api/phan_bo/goi_y_chi_tieu"
    _tra = chay.handler._tra
    do_GET = chay.handler.do_GET

    def do_POST(self):
        try:
            self._xu_ly()
        except Exception as loi:  # noqa: BLE001 - AV1: bộ bắt cuối; chỉ ghi loại lỗi (thông điệp có thể chứa dữ liệu học sinh)
            chay.xuat.ghi_loi("/api/phan_bo/goi_y_chi_tieu", type(loi).__name__)
            self._tra(500, {"ok": False, "data": None, "errors": [{"code": "loi_chung", "params": {}}]})

    def _xu_ly(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > chay.TOI_DA_BYTE:
                return self._tra(413, _loi("tep_khong_hop_le", path="request"))
            body = chay.xuat.doc_json(self.rfile.read(n) or b"{}")
            if not isinstance(body, dict) or not isinstance(body.get("du_lieu"), dict):
                raise ValueError("body")
        except (ValueError, TypeError):
            return self._tra(400, _loi("tep_khong_hop_le", path="request"))
        ma, loi = chay.xuat.xac_thuc_admin(body.get("term_id"), self.headers.get("Authorization"),
                                           buoc_hai=self.headers.get("x-cm-buoc-hai"))
        if loi:
            return self._tra(ma, _loi(loi))
        kq = goi_y(body["du_lieu"], body.get("seed"), body.get("ket_qua"), body.get("buoc"))
        self._tra(200 if kq["ok"] else 400, kq)
