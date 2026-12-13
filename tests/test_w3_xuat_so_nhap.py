# -*- coding: utf-8 -*-
"""W3-L1: Sổ nhập xuất từ WEB trùng khít với đường xuất của KIOSK (`dk_xuat_so_nhap`), 3 seed.

Tệp mẫu `web/tests/fixtures/dang_ky_mau.json` là JSON `dinhDang` 1 mà bộ dựng TypeScript (`xuat_so_nhap.ts`)
tạo ra (test vitest `xuat_so_nhap.test.ts` giữ hai bên khớp). Ở đây:
  * đường KIOSK: nạp đúng dữ liệu đó vào bảng `dk_*` bằng API của kiosk (huy chương chỉnh tay đi qua `buoi_tay`),
    `dk_xuat_so_nhap` -> bật luật -> `import_so_nhap` -> `run_pipeline(seed)`;
  * đường WEB: `web/api/so_nhap/xuat.py::xuat(JSON)` -> `import_so_nhap` -> `run_pipeline(seed)`.
So từng dòng `match_results` và bộ số bốc thăm. Dữ liệu MÔ PHỎNG. Bất biến 7: không đổi cột Sổ nhập.
"""
import base64
import importlib.util
import json
import os
import sqlite3

import pytest

import cau_hinh_ws as ch
from api import PipelineAPI

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAU = os.path.join(GOC, "web", "tests", "fixtures", "dang_ky_mau.json")
XUAT_PY = os.path.join(GOC, "web", "api", "so_nhap", "xuat.py")
SEEDS = (1, 7, 42)


def ok(r):
    assert r["ok"], r
    return r["data"]


@pytest.fixture(scope="module")
def mau():
    with open(MAU, encoding="utf-8") as f:
        return json.load(f)


@pytest.fixture(scope="module")
def xuat_web():
    spec = importlib.util.spec_from_file_location("w3_xuat", XUAT_PY)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def _dung_kiosk(thu_muc, mau):
    """Nạp `mau` vào CSDL kiosk bằng chính API dk_*; trả (api, token quản trị)."""
    api = PipelineAPI(str(thu_muc / "app.db"))
    ok(api.dk_khoi_tao("matkhau", "TRUONG", mau["buoi"], [10, 12]))
    qt = ok(api.dk_dang_nhap("quan_tri", "", "matkhau"))["token"]
    for i, c in enumerate(mau["clb"], start=1):
        ok(api.dk_phong_luu(qt, c["phong"], c["sucChuaPhong"]))
    ok(api.dk_chuyen_giai_doan(qt, "gv_dang_ky"))
    pin = ok(api.dk_gv_tao_hang_loat(qt, "\n".join("GV%d" % i for i in range(len(mau["clb"])))))["da_tao"]
    tok = [ok(api.dk_dang_nhap("giao_vien", x["ten"], x["pin"]))["token"] for x in pin]
    id_cua = {}
    for i, c in enumerate(mau["clb"]):
        kw = {"diem_san": c["diemSan"]} if c["loai"] == "Tuyển chọn" else {}
        cid = ok(api.dk_clb_luu(tok[i], {"ten": c["ten"], "buoi": c["buoi"], "loai": c["loai"], "phong_id": i + 1,
                                         "chi_tieu": c["chiTieu"] or 20, "khoi_tu": 10, "khoi_den": 12, **kw}))["clb_id"]
        ok(api.dk_clb_duyet(qt, cid, "duyet"))
        id_cua[c["ma"]] = cid
    assert {c["ma"]: "CLB%03d" % id_cua[c["ma"]] for c in mau["clb"]} == {c["ma"]: c["ma"] for c in mau["clb"]}, \
        "mã CLB của mẫu phải trùng mã kiosk tự sinh (CLB%03d)"
    pins = ok(api.dk_hs_nap_danh_sach(qt, "\n".join("%s\t%s\t%s" % (h["ma"], h["hoTen"], h["lop"])
                                                    for h in mau["hocSinh"])))["pin"]
    ok(api.dk_chuyen_giai_doan(qt, "hs_dang_ky"))
    pin_cua = {p["ma"]: p["pin"] for p in pins}
    thi = []
    for h in mau["hocSinh"]:
        tk = ok(api.dk_dang_nhap("hoc_sinh", h["ma"], pin_cua[h["ma"]]))["token"]
        nv = [{"clb_id": id_cua[x["clb"]], "thi": x["thi"], "huy_chuong": x["huyChuong"]} for x in h["nv"]]
        ok(api.dk_hs_luu(tk, nv, buoi_tay=list(mau["buoi"])))   # huy chương của mẫu giữ nguyên: mặc định hay đã chỉnh tay
        thi += [(h["ma"], id_cua[x["clb"]], x["diem"]) for x in h["nv"] if x["thi"]]
    ok(api.dk_chuyen_giai_doan(qt, "nhap_diem"))
    for ma, cid, diem in thi:
        ok(api.dk_diem_dat(qt, ma, cid, str(diem)))
    return api, qt


def _chay(api, b64, seed):
    r = api.import_so_nhap(b64)
    assert r["ok"] and r["errors"] == [], r
    assert api.run_pipeline(seed=seed)["ok"]
    c = sqlite3.connect(api.db_path)
    try:
        mr = c.execute("SELECT student_id, buoi, club_id, round_num, matched_tier, rank_in_student_pref "
                       "FROM match_results ORDER BY student_id, buoi").fetchall()
        stb = c.execute("SELECT student_id, stb_number FROM students ORDER BY student_id").fetchall()
    finally:
        c.close()
    return mr, stb


@pytest.fixture(scope="module")
def kiosk(tmp_path_factory, mau):
    thu_muc = tmp_path_factory.mktemp("kiosk_goc")
    api, qt = _dung_kiosk(thu_muc, mau)
    return thu_muc, api, qt


def test_mau_dung_la_du_lieu_kiosk_tu_xuat(kiosk, mau):
    """Chặn mẫu «tự bịa»: JSON mà kiosk tự xuất từ đúng dữ liệu đó == mẫu (cả huy chương đã chỉnh tay)."""
    _, api, qt = kiosk
    assert ok(api.dk_xuat_ban_mau(qt)) == mau


def test_mau_du_da_dang(mau):
    loai = {c["loai"] for c in mau["clb"]}
    assert loai == {"Tự do", "Giới hạn", "Tuyển chọn"} and len(mau["buoi"]) == 2
    hc = {n["huyChuong"] for h in mau["hocSinh"] for n in h["nv"]}
    assert {"Vàng", "Bạc", "Đồng", None} == hc
    # có em chỉnh tay: huy chương KHÔNG theo thứ tự mặc định ở ít nhất một buổi
    chinh_tay = 0
    loai_cua = {c["ma"]: c["loai"] for c in mau["clb"]}
    buoi_cua = {c["ma"]: c["buoi"] for c in mau["clb"]}
    for h in mau["hocSinh"]:
        for b in mau["buoi"]:
            ds = [n for n in h["nv"] if buoi_cua[n["clb"]] == b and loai_cua[n["clb"]] != "Tự do"]
            if [n["huyChuong"] for n in ds[:3]] != ["Vàng", "Bạc", "Đồng"][:len(ds)]:
                chinh_tay += 1
    assert chinh_tay >= 3
    assert any(x["thi"] for h in mau["hocSinh"] for x in h["nv"])


def test_web_xuat_cung_so_nhap_voi_kiosk(kiosk, mau, xuat_web, tmp_path):
    """Hai đường tạo cùng nội dung Sổ nhập (đọc lại bằng `so_nhap`), không chỉ cùng kết quả xếp."""
    import io
    import openpyxl
    _, api, qt = kiosk
    tep = str(tmp_path / "kiosk.xlsx")
    ok(api.dk_xuat_so_nhap(qt, tep))
    kq = xuat_web.xuat(mau)
    assert kq["ok"] and kq["errors"] == []
    assert kq["data"]["so_clb"] == len(mau["clb"]) and kq["data"]["so_hs"] == len(mau["hocSinh"])

    def noi_dung(nguon):
        wb = openpyxl.load_workbook(nguon, data_only=True)
        return {ws.title: [list(r) for r in ws.iter_rows(values_only=True)] for ws in wb.worksheets}
    web = noi_dung(io.BytesIO(base64.b64decode(kq["data"]["so_nhap_b64"])))
    assert web == noi_dung(tep) and web


@pytest.mark.parametrize("seed", SEEDS)
def test_trung_khit_match_results_va_stb(kiosk, mau, xuat_web, tmp_path, seed):
    import shutil
    goc, _, qt = kiosk
    # Đường KIOSK: dk_xuat_so_nhap -> bật luật -> import_so_nhap -> run_pipeline (như test_dk4_hai_duong_trung_khit).
    d_k = tmp_path / "k"
    d_k.mkdir()
    shutil.copy(goc / "app.db", d_k / "app.db")
    k = PipelineAPI(str(d_k / "app.db"))
    qk = ok(k.dk_dang_nhap("quan_tri", "", "matkhau"))["token"]
    ok(k.dk_xuat_so_nhap(qk, str(d_k / "so.xlsx")))
    ch.ghi_cau_hinh(k.db_path, {"rules": {"fa_daa": True, "wharton": True}})
    with open(d_k / "so.xlsx", "rb") as f:
        mr_k, stb_k = _chay(k, base64.b64encode(f.read()).decode("ascii"), seed)
    # Đường WEB: JSON mẫu -> xuat.py -> import_so_nhap -> run_pipeline (CSDL mới, cấu hình mặc định + cùng luật).
    d_w = tmp_path / "w"
    d_w.mkdir()
    w = PipelineAPI(str(d_w / "app.db"))
    ch.ghi_cau_hinh(w.db_path, {"rules": {"fa_daa": True, "wharton": True}})
    kq = xuat_web.xuat(mau)
    assert kq["ok"], kq
    mr_w, stb_w = _chay(w, kq["data"]["so_nhap_b64"], seed)
    assert len(mr_k) >= len(mau["hocSinh"]) and mr_k == mr_w
    assert stb_k == stb_w and any(x[1] is not None for x in stb_k)


def test_seed_khac_cho_so_boc_tham_khac(mau, xuat_web, tmp_path):
    """Chặn so «trùng» vì cả hai bên cùng bỏ qua seed."""
    b64 = xuat_web.xuat(mau)["data"]["so_nhap_b64"]
    ra = []
    for i, seed in enumerate((1, 7)):
        d = tmp_path / ("s%d" % i)
        d.mkdir()
        a = PipelineAPI(str(d / "app.db"))
        ch.ghi_cau_hinh(a.db_path, {"rules": {"fa_daa": True, "wharton": True}})
        ra.append(_chay(a, b64, seed)[1])
    assert ra[0] != ra[1]


def test_du_lieu_sai_khong_co_so_nhap(xuat_web, mau):
    xau = json.loads(json.dumps(mau))
    xau["hocSinh"][0]["nv"][0]["clb"] = "CLB999"
    r = xuat_web.xuat(xau)
    assert not r["ok"] and r["data"] is None
    assert r["errors"][0]["code"] == "dk_khong_xuat_duoc" and "CLB999" in r["errors"][0]["params"]["detail"]
    r2 = xuat_web.xuat({"dinhDang": 2})
    assert not r2["ok"] and r2["errors"][0]["code"] == "dk_khong_xuat_duoc"
