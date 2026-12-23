# -*- coding: utf-8 -*-
"""C1: xếp trên WEB (`web/api/phan_bo/chay.py::xep`) cho CÙNG kết quả với nút "Chốt và xếp" của KIOSK (parity từ ngày đầu).

Đường KIOSK: dữ liệu mẫu `web/tests/fixtures/dang_ky_mau.json` nạp vào bảng `dk_*` bằng API kiosk, rồi `dk_chot_va_xep(seed)`.
Đường WEB: chính JSON đó (bộ dựng TypeScript tạo ra) -> `xep(JSON, seed)`.
So từng dòng `match_results`, bộ số bốc thăm, và bảng lý do `fa_ly_do` của lần chạy. Dữ liệu MÔ PHỎNG.
"""
import copy
import importlib.util
import os
import shutil
import sqlite3

import pytest

from api import PipelineAPI
from test_w3_xuat_so_nhap import _dung_kiosk, mau, ok  # noqa: F401  (fixture `mau` dùng lại)

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHAY_PY = os.path.join(GOC, "web", "api", "phan_bo", "chay.py")
SEEDS = (1, 7, 42)


@pytest.fixture(scope="module")
def chay_web():
    spec = importlib.util.spec_from_file_location("c1_chay", CHAY_PY)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@pytest.fixture(scope="module")
def kiosk(tmp_path_factory, mau):  # noqa: F811
    thu_muc = tmp_path_factory.mktemp("c1_kiosk")
    _dung_kiosk(thu_muc, mau)
    return thu_muc


def _kiosk_xep(goc, tmp_path, seed):
    d = tmp_path / "k"
    d.mkdir()
    shutil.copy(goc / "app.db", d / "app.db")
    k = PipelineAPI(str(d / "app.db"))
    qt = ok(k.dk_dang_nhap("quan_tri", "", "matkhau"))["token"]
    ok(k.dk_chot_va_xep(qt, seed))
    c = sqlite3.connect(k.db_path)
    try:
        run_id = c.execute("SELECT MAX(run_id) FROM run_history").fetchone()[0]
        mr = [list(x) for x in c.execute("SELECT student_id, buoi, club_id, matched_tier, rank_in_student_pref, round_num "
                                         "FROM match_results ORDER BY student_id, buoi")]
        stb = [list(x) for x in c.execute("SELECT student_id, stb_number FROM students ORDER BY student_id")]
        ld = c.execute("SELECT student_id, buoi, club_id, rank_in_list, outcome, reason, waitlist_pos FROM fa_ly_do "
                       "WHERE run_id = ? ORDER BY student_id, buoi, rank_in_list, club_id", (run_id,)).fetchall()
    finally:
        c.close()
    return mr, stb, [list(x) for x in ld]


@pytest.mark.parametrize("seed", SEEDS)
def test_web_trung_khit_kiosk(kiosk, mau, chay_web, tmp_path, seed):  # noqa: F811
    mr_k, stb_k, ld_k = _kiosk_xep(kiosk, tmp_path, seed)
    kq = chay_web.xep(mau, seed, thu_muc_tam=str(tmp_path))
    assert kq["ok"] and kq["errors"] == [], kq
    d = kq["data"]
    assert d["seed"] == seed and len(d["rows"]) >= len(mau["hocSinh"])
    assert d["rows"] == mr_k
    assert d["stb"] == stb_k and any(x[1] is not None for x in stb_k)
    assert [[x["student_id"], x["buoi"], x["club_id"], x["rank"], x["outcome"], x["reason"], x["waitlist_pos"]]
            for x in d["ly_do"]] == ld_k and ld_k
    # mỗi dòng lý do có câu tiếng Việt, và câu không chứa mã học sinh khác
    ma_hs = {h["ma"] for h in mau["hocSinh"]}
    for x in d["ly_do"]:
        assert x["cau"], x
        assert not any(m in x["cau"] for m in ma_hs - {x["student_id"]}), x


def test_cung_seed_cung_ket_qua_seed_khac_doi_boc_tham(mau, chay_web, tmp_path):  # noqa: F811
    a = chay_web.xep(mau, 7, thu_muc_tam=str(tmp_path))["data"]
    b = chay_web.xep(mau, 7, thu_muc_tam=str(tmp_path))["data"]
    c = chay_web.xep(mau, 8, thu_muc_tam=str(tmp_path))["data"]
    assert a["sha256"] == b["sha256"] and a["stb"] == b["stb"]
    assert c["stb"] != a["stb"]
    assert not [x for x in os.listdir(tmp_path) if x.startswith("c1_")], "thư mục tạm phải được dọn"


@pytest.mark.parametrize("seed", [-1, 2 ** 31, "7", True, None, 1.5])
def test_seed_sai_bi_tu_choi(mau, chay_web, seed):  # noqa: F811
    r = chay_web.xep(mau, seed)
    assert not r["ok"] and r["errors"][0]["code"] == "dk_chot_seed_sai"


def test_du_lieu_sai(mau, chay_web):  # noqa: F811
    import json
    xau = json.loads(json.dumps(mau))
    xau["hocSinh"][0]["nv"][0]["clb"] = "CLB999"
    r = chay_web.xep(xau, 1)
    assert not r["ok"] and r["errors"][0]["code"] == "dk_khong_xuat_duoc"
    assert chay_web.xep("x", 1)["errors"][0]["code"] == "tep_khong_hop_le"


def _doi_nhan(mau, doi):  # noqa: F811
    d = copy.deepcopy(mau)
    d["buoi"] = [doi[b] for b in d["buoi"]]
    for c in d["clb"]:
        c["buoi"] = doi[c["buoi"]]
    return d


def test_dt7_bang_doi_ve_nhan_buoi_goc(mau, chay_web, tmp_path):  # noqa: F811
    """DT7: trường đặt tên buổi có dấu cách / chữ hoa. Động cơ đổi thành mã chuẩn, web tra theo tên gốc nên cần bảng đổi."""
    ten = ["Chiều thứ Ba", "Thứ Tư", "Buổi Sáng Thứ Bảy", "Tối thứ Sáu", "Chủ nhật tuần 1", "Giờ Trưa"]
    doi = dict(zip(mau["buoi"], ten))
    assert len(doi) == len(mau["buoi"])
    kq = chay_web.xep(_doi_nhan(mau, doi), 7, thu_muc_tam=str(tmp_path))
    assert kq["ok"], kq
    b = kq["data"]["nhan_buoi"]
    assert {b[r[1]] for r in kq["data"]["rows"]} == {b[x["buoi"]] for x in kq["data"]["ly_do"]} == set(doi.values())


def test_dt7_hai_buoi_trung_ma_chuan_thi_bao_loi(mau, chay_web, tmp_path):  # noqa: F811
    d = copy.deepcopy(mau)
    d["buoi"] = [*d["buoi"], "Thứ Ba", "T3"]
    kq = chay_web.xep(d, 7, thu_muc_tam=str(tmp_path))
    assert not kq["ok"] and kq["errors"][0]["code"] == "tep_khong_hop_le"
