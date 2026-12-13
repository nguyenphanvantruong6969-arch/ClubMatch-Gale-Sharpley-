# -*- coding: utf-8 -*-
"""C2: câu lý do trên trang kết quả của học sinh trùng câu của động cơ.

1. Tệp mẫu `web/tests/fixtures/ly_do_mau.json` (vitest so câu tiếng Việt của trang với tệp này) phải khớp
   `fa_ly_do.cau_ly_do` của động cơ: đổi câu ở động cơ mà quên đổi trang thì test này đỏ.
2. Hàm xếp trên web gửi kèm các số của câu (điểm chuẩn, điểm của chính em, số em hoà, số chỗ cuối) đúng như bảng
   `fa_ly_do` của kiosk, và KHÔNG gửi số bốc thăm của em khác (`cut_stb`) hay mức huy chương cắt (`cut_medal`).
Dữ liệu MÔ PHỎNG.
"""
import json
import os
import shutil
import sqlite3

import fa_ly_do
from api import PipelineAPI
from test_c1_phan_bo_dong_co import chay_web, kiosk  # noqa: F401
from test_w3_xuat_so_nhap import mau, ok  # noqa: F401

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAU_LY_DO = os.path.join(GOC, "web", "tests", "fixtures", "ly_do_mau.json")
SO = ("cut_score", "diem_em", "n_hoa", "k_cho")


def test_tep_mau_khop_cau_cua_dong_co():
    ds = json.load(open(MAU_LY_DO, encoding="utf-8"))
    ma = {x["line"]["reason"] for x in ds}
    assert ma >= {"ACCEPTED", "SCORE", "MEDAL", "RESERVED", "LOTTERY", "BELOW_PASS", "NOT_ATTEMPTED", "CLUB_CLOSED",
                  "KHONG_DANG_KY", "HET_NGUYEN_VONG"}
    for x in ds:
        d = dict(x["line"], rank_in_list=x["line"]["rank"])
        assert fa_ly_do.cau_ly_do(d, x["ten_clb"]) == x["cau"], x


def test_web_gui_so_cua_cau_dung_nhu_kiosk(mau, kiosk, chay_web, tmp_path):  # noqa: F811
    d = tmp_path / "k"
    d.mkdir()
    shutil.copy(kiosk / "app.db", d / "app.db")
    k = PipelineAPI(str(d / "app.db"))
    ok(k.dk_chot_va_xep(ok(k.dk_dang_nhap("quan_tri", "", "matkhau"))["token"], 7))
    c = sqlite3.connect(k.db_path)
    try:
        run_id = c.execute("SELECT MAX(run_id) FROM run_history").fetchone()[0]
        ld = [list(x) for x in c.execute("SELECT %s FROM fa_ly_do WHERE run_id = ? ORDER BY student_id, buoi, rank_in_list, "
                                         "club_id" % ", ".join(SO), (run_id,))]
    finally:
        c.close()
    web = chay_web.xep(mau, 7, thu_muc_tam=str(tmp_path))["data"]["ly_do"]
    assert [[x[s] for s in SO] for x in web] == ld and ld
    for x in web:
        assert "cut_stb" not in x and "cut_medal" not in x and "stb_number" not in x
