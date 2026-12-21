# -*- coding: utf-8 -*-
"""LT5: script diễn tập khôi phục (.github/dien_tap_khoi_phuc.py).

D1  Chọn bản sao lưu mới nhất còn hạn; bỏ artifact khác tên và bản hết hạn.
D2  Chấm điểm một CSDL có đủ migration (fixture W2): đạt; bảng tắt RLS, mất trigger chỉ-thêm, bản quá cũ: trượt.
D3  Dòng kết quả khớp cột của bảng trong docs/huong_dan/DIEN_TAP_KHOI_PHUC.md.
Dữ liệu MÔ PHỎNG.
"""
import datetime as dt
import importlib.util
import os

from test_w2_rls import pg  # noqa: F401

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("dien_tap", os.path.join(ROOT, ".github", "dien_tap_khoi_phuc.py"))
dt_kp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(dt_kp)
HOM_NAY = dt.date(2026, 12, 20)


def test_D1_chon_ban_moi_nhat_con_han():
    ds = [{"id": 1, "name": "sao-luu-2026-12-07", "expired": False, "created_at": "2026-12-07T19:05:00Z"},
          {"id": 2, "name": "sao-luu-2026-12-14", "expired": False, "created_at": "2026-12-14T19:05:00Z"},
          {"id": 3, "name": "sao-luu-2026-12-21", "expired": True, "created_at": "2026-12-21T19:05:00Z"},
          {"id": 4, "name": "khac-2026-12-30", "expired": False, "created_at": "2026-12-30T19:05:00Z"}]
    assert dt_kp.chon_ban(ds)["id"] == 2
    assert dt_kp.chon_ban([]) is None
    assert dt_kp.tuoi_ngay("sao-luu-2026-12-14", HOM_NAY) == 6


def _pg_env(pg):  # noqa: F811
    e = {k: v for k, v in pg.env.items() if k.startswith("PG")}
    e["PGDATABASE"] = pg.db
    return e


def test_D2_csdl_day_du_thi_dat(pg):  # noqa: F811
    so = dt_kp.cham(_pg_env(pg))
    assert int(so["so_bang"]) >= 40 and so["bang_tat_rls"] == "" and so["ham_thieu_search_path"] == ""
    assert dt_kp.ket_luan(so, 6) == []


def test_D2_cac_loi_bi_bat():
    tot = {"so_bang": "45", "bang_tat_rls": "", "audit_chi_them": "2", "ham_thieu_search_path": "", "tong_dong": "100"}
    assert dt_kp.ket_luan(tot, 8) == []
    assert "ban sao luu moi nhat da 9 ngay" in dt_kp.ket_luan(tot, 9)[0]
    assert dt_kp.ket_luan(dict(tot, bang_tat_rls="profile"), 1) == ["bang chua bat RLS: profile"]
    assert dt_kp.ket_luan(dict(tot, audit_chi_them="1"), 1) == ["audit_log mat trigger chi-them"]
    assert dt_kp.ket_luan(dict(tot, so_bang="0"), 1) == ["khong co bang public nao"]


def test_D2_bang_tat_rls_trong_csdl_that(pg):  # noqa: F811
    rc, _, err = pg.psql("create table public.lt5_tam (x int);", migration=True)
    assert rc == 0, err
    try:
        so = dt_kp.cham(_pg_env(pg))
        assert "lt5_tam" in so["bang_tat_rls"]
    finally:
        pg.psql("drop table public.lt5_tam;", migration=True)


def test_D3_dong_khop_bang_trong_tai_lieu():
    so = {"so_bang": "45", "tong_dong": "1234"}
    dong = dt_kp.dong_ket_qua(HOM_NAY, "sao-luu-2026-12-14", 6, 312, so, [])
    assert dong == "| 2026-12-20 | sao-luu-2026-12-14 | 6 | 312 | 45 | 1234 | DAT |"
    with open(os.path.join(ROOT, "docs", "huong_dan", "DIEN_TAP_KHOI_PHUC.md"), encoding="utf-8") as f:
        tieu_de = [x for x in f.read().splitlines() if x.startswith("| Ngày")][0]
    assert tieu_de.count("|") == dong.count("|")
    assert "TRUOT: a; b" in dt_kp.dong_ket_qua(HOM_NAY, "sao-luu-2026-12-14", 6, 1, so, ["a", "b"])
