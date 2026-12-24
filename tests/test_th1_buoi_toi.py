# -*- coding: utf-8 -*-
"""TH1: `buoi_toi_cua_toi` chỉ trả phòng của buổi sắp tới cho chính học sinh đang giữ chỗ.

Fixture C1: học kỳ TD (PUBLISHED). s1 đang giữ chỗ ở LD (c1 phụ trách), s2 ở FD. Mỗi lần thử nằm trong BEGIN ... ROLLBACK.
Dữ liệu MÔ PHỎNG.
"""
import glob
import os

import pytest

from test_c1_phan_bo import _ma  # noqa: F401
from test_w2_rls import NEON, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_ql3_6_cong_cu_clb import HN, _goi, _kq, _ms

TD, LD, FD = G["TD"], G["LD"], G["FD"]
GOI = "select public.buoi_toi_cua_toi('%s')::text; " % TD


def _buoi(club=LD, lech=1, phong="Phòng A204", ghi_chu="ghi chu rieng"):
    """Một dòng nhật ký, chèn thẳng bằng quyền chủ sở hữu (huỷ khi rollback)."""
    return ("insert into public.club_session_log (term_id, club_id, ngay, noi_dung, dia_diem, so_phut) "
            "values ('%s', '%s', %s + %d, '%s', '%s', 45); " % (TD, club, HN, lech, ghi_chu, phong))


def _doi(hs, club):
    """Đổi chỗ của học sinh sau công bố (C6): dòng placement_change mới nhất thắng."""
    return ("insert into public.placement_change (term_id, membership_id, day_id, club_id, ly_do) "
            "values ('%s', %s, '%s', %s, 'tra_cho'); " % (TD, _ms(hs), G["dD"], "null" if club is None else "'%s'" % club))


HAI_CLB = _buoi() + _buoi(FD, 2, "Phòng nhạc")


def _phong(pg, actor, them, pha="PUBLISHED"):  # noqa: F811
    d = _kq(_goi(pg, actor, GOI, pha=pha, them=them)[0])
    assert d["ok"], d
    return [(x["club_id"], x["dia_diem"]) for x in d["data"]]


def test_th1_chi_clb_cua_minh(pg):  # noqa: F811
    assert _phong(pg, "s1", HAI_CLB) == [(LD, "Phòng A204")]
    assert _phong(pg, "s2", HAI_CLB) == [(FD, "Phòng nhạc")]


@pytest.mark.parametrize("pha", ["PUBLISHED", "APPEAL", "MONITORING"])
def test_th1_moi_pha_sau_cong_bo(pg, pha):  # noqa: F811
    assert _phong(pg, "s1", _buoi(), pha=pha) == [(LD, "Phòng A204")]


def test_th1_doi_clb_thi_thay_clb_moi(pg):  # noqa: F811
    assert _phong(pg, "s1", HAI_CLB + _doi("s1", FD)) == [(FD, "Phòng nhạc")]


def test_th1_tra_cho_thi_khong_con_phong(pg):  # noqa: F811
    assert _phong(pg, "s1", HAI_CLB + _doi("s1", None)) == []


@pytest.mark.parametrize("actor", ["c1", "a1"])
def test_th1_nguoi_trong_truong_khong_giu_cho(pg, actor):  # noqa: F811
    assert _phong(pg, actor, HAI_CLB) == []


@pytest.mark.parametrize("actor", ["p1", "a2", "o1", "x1"])
def test_th1_nguoi_ngoai_truong_va_phu_huynh(pg, actor):  # noqa: F811
    assert _ma(_kq(_goi(pg, actor, GOI, them=HAI_CLB)[0])) == "khong_du_quyen"


def test_th1_an_danh(pg):  # noqa: F811
    rc, _, err = pg.psql("begin; set local role anonymous; %s rollback;" % GOI)
    assert rc != 0 and "permission denied" in err


@pytest.mark.parametrize("pha", ["OPEN", "CLOSED", "ALLOCATED", "ARCHIVED"])
def test_th1_sai_pha(pg, pha):  # noqa: F811
    assert _ma(_kq(_goi(pg, "s1", GOI, pha=pha, them=_buoi())[0])) == "sai_giai_doan_cho"


@pytest.mark.parametrize("lech,co", [(-1, False), (0, True), (14, True), (15, False)])
def test_th1_cua_so_ngay(pg, lech, co):  # noqa: F811
    assert bool(_phong(pg, "s1", _buoi(lech=lech))) is co


def test_th1_phong_trong_thi_bo_dong(pg):  # noqa: F811
    assert _phong(pg, "s1", _buoi(phong="")) == []


def test_th1_khong_bao_gio_lo_ghi_chu(pg):  # noqa: F811
    out = _goi(pg, "s1", GOI, them=_buoi())[0]
    d = _kq(out)["data"][0]
    assert sorted(d) == ["club_id", "dia_diem", "ngay"]
    assert "ghi chu rieng" not in out


def test_th1_bang_nhat_ky_van_dong(pg):  # noqa: F811
    rc, _, err = _as(pg, "s1", "", "select * from public.club_session_log; ")
    assert rc != 0 and "permission denied" in err


def test_th1_migration_chay_lai_duoc(pg):  # noqa: F811
    f, = glob.glob(os.path.join(NEON, "migrations", "*_th1_buoi_toi.sql"))
    rc, _, err = pg.psql(open(f, encoding="utf-8").read(), migration=True)
    assert rc == 0, err
