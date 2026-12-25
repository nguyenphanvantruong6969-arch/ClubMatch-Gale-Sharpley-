# -*- coding: utf-8 -*-
"""BN1: báo nghỉ một buổi hoặc đổi phòng bằng một bước, cả câu lạc bộ nhận tin.

Fixture C1: học kỳ TD (PUBLISHED). s1 đang giữ chỗ ở LD (c1 phụ trách), s2 ở FD. Mỗi lần thử nằm trong BEGIN ... ROLLBACK.
Dữ liệu MÔ PHỎNG.
"""
import glob
import os

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, _ma  # noqa: F401
from test_w2_rls import NEON, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_ql3_6_cong_cu_clb import BO_NHIEM, HN, _doi, _ghi_buoi, _goi, _ho, _kq, _ms

TD, LD, FD = G["TD"], G["LD"], G["FD"]


def _nghi(lech=1, club=LD, ly_do="Thi giữa kỳ", tieu_de="Nghỉ buổi", noi_dung="Câu lạc bộ nghỉ."):
    return "select public.bao_nghi_buoi('%s', %s + %d, '%s', '%s', '%s')::text; " % (club, HN, lech, ly_do, tieu_de, noi_dung)


def _mo(lech=1, club=LD):
    return "select public.mo_lai_buoi('%s', %s + %d, 'Sinh hoạt lại', 'Vẫn sinh hoạt.')::text; " % (club, HN, lech)


def _phong(phong="Phòng B1", lech=1, club=LD):
    return "select public.bao_doi_phong('%s', %s + %d, '%s', 'Đổi phòng', 'Phòng mới.')::text; " % (club, HN, lech, phong)


def _diem(lui=0, hs="s1"):
    return ("select public.diem_danh('%s', %s - %d, jsonb_build_array(jsonb_build_object('membership_id', %s, 'trang_thai', 'vang')))::text; "
            % (LD, HN, lui, _ms(hs)))


DEM = ("reset role; select count(*) from public.club_buoi_nghi; "
       "select count(*) from public.club_notice where club_id = '%s'; " % LD)


@pytest.mark.parametrize("actor", ["c1", "a1"])
def test_bn1_nghi_va_bao_ca_clb(pg, actor):  # noqa: F811
    out = _goi(pg, actor, _nghi() + DEM + "select count(*) from public.notification where kind = 'thong_bao_clb';")
    d = _kq(out[0])
    assert d["ok"] and d["data"]["da_gui"] is True and d["data"]["so_nhan"] == 1, d
    assert out[1:] == ["1", "1", "1"]


@pytest.mark.parametrize("actor", ["s1", "s2", "p1", "a2", "o1", "x1"])
@pytest.mark.parametrize("goi", [_nghi, _mo, _phong])
def test_bn1_nguoi_khac(pg, actor, goi):  # noqa: F811
    out = _goi(pg, actor, goi() + DEM)
    assert _ma(_kq(out[0])) == "khong_du_quyen" and out[1:] == ["0", "0"]


@pytest.mark.parametrize("goi", [_nghi, _mo, _phong])
def test_bn1_ban_can_su_khong_duoc(pg, goi):  # noqa: F811
    assert _ma(_kq(_goi(pg, "s1", goi(), them=BO_NHIEM)[0])) == "khong_du_quyen"


@pytest.mark.parametrize("goi", [_nghi, _mo, _phong])
def test_bn1_giao_vien_clb_khac(pg, goi):  # noqa: F811
    assert _ma(_kq(_goi(pg, "c1", goi(club=FD))[0])) == "khong_du_quyen"


def test_bn1_an_danh(pg):  # noqa: F811
    rc, _, err = pg.psql("begin; set local role anonymous; %s rollback;" % _nghi())
    assert rc != 0 and "permission denied" in err


@pytest.mark.parametrize("pha", ["OPEN", "CLOSED", "ALLOCATED", "ARCHIVED"])
@pytest.mark.parametrize("goi", [_nghi, _mo, _phong])
def test_bn1_sai_pha(pg, pha, goi):  # noqa: F811
    assert _ma(_kq(_goi(pg, "c1", goi(), pha=pha)[0])) == "sai_giai_doan_cho"


@pytest.mark.parametrize("pha", ["APPEAL", "MONITORING"])
def test_bn1_cac_pha_sau(pg, pha):  # noqa: F811
    assert _kq(_goi(pg, "c1", _nghi(), pha=pha)[0])["ok"]


@pytest.mark.parametrize("lech,ma", [(-1, "ngay_buoi_sai"), (121, "ngay_buoi_sai"), (0, None), (120, None)])
@pytest.mark.parametrize("goi", [_nghi, _phong])
def test_bn1_cua_so_ngay(pg, lech, ma, goi):  # noqa: F811
    d = _kq(_goi(pg, "c1", goi(lech=lech))[0])
    assert (d["ok"] if ma is None else _ma(d) == ma), d


def test_bn1_ly_do_qua_dai(pg):  # noqa: F811
    out = _goi(pg, "c1", _nghi(ly_do="x" * 201) + _nghi(ly_do="x" * 200))
    assert _ma(_kq(out[0])) == "du_lieu_sai" and _kq(out[1])["ok"]


def test_bn1_da_diem_danh_hom_nay(pg):  # noqa: F811
    out = _goi(pg, "c1", _diem() + _nghi(lech=0) + DEM)
    assert _kq(out[0])["ok"] and _ma(_kq(out[1])) == "buoi_da_diem_danh" and out[2:] == ["0", "0"]


def test_bn1_bam_hai_lan_gui_mot_lan(pg):  # noqa: F811
    out = _goi(pg, "c1", _nghi() + _nghi(ly_do="khac") + DEM + "select ly_do from public.club_buoi_nghi;")
    assert _kq(out[1])["ok"] and _kq(out[1])["data"]["da_gui"] is False
    assert out[2:] == ["1", "1", "Thi giữa kỳ"]


def test_bn1_sinh_hoat_lai(pg):  # noqa: F811
    out = _goi(pg, "c1", _nghi() + _mo() + _mo() + DEM)
    assert _kq(out[1])["data"]["da_gui"] is True and _kq(out[2])["data"]["da_gui"] is False
    assert out[3:] == ["0", "2"]


def test_bn1_mo_lai_buoi_da_qua_khong_gui_tin(pg):  # noqa: F811
    cu = ("insert into public.club_buoi_nghi (term_id, club_id, ngay) values ('%s', '%s', %s - 3); " % (TD, LD, HN))
    out = _goi(pg, "c1", _mo(lech=-3) + _diem(lui=3) + DEM, them=cu)
    assert _kq(out[0])["data"]["da_gui"] is False and _kq(out[1])["ok"] and out[2:] == ["0", "0"]


DA_GUI_10 = ("insert into public.audit_log (org_id, actor_id, action, entity, entity_id) "
             "select t.org_id, null, 'dang_thong_bao_clb', 'club', '%s' from public.term t, generate_series(1, 10) where t.id = '%s'; "
             % (LD, TD))


def test_bn1_het_han_muc_thi_khong_doi_gi(pg):  # noqa: F811
    out = _goi(pg, "c1", _nghi() + _phong(lech=2) + DEM + "select count(*) from public.club_session_log;", them=DA_GUI_10)
    assert [_ma(_kq(x)) for x in out[:2]] == ["qua_nhieu_thong_bao"] * 2
    assert out[2:] == ["0", "0", "0"]


def test_bn1_tin_sai_do_dai_thi_khong_doi_gi(pg):  # noqa: F811
    out = _goi(pg, "c1", _nghi(noi_dung="x" * 2001) + DEM)
    assert _ma(_kq(out[0])) == "thong_bao_sai_do_dai" and out[1:] == ["0", "0"]


def test_bn1_het_han_muc_thi_mo_lai_khong_doi_gi(pg):  # noqa: F811
    cu = "insert into public.club_buoi_nghi (term_id, club_id, ngay) values ('%s', '%s', %s + 1); " % (TD, LD, HN)
    out = _goi(pg, "c1", _mo() + DEM, them=DA_GUI_10 + cu)
    assert _ma(_kq(out[0])) == "qua_nhieu_thong_bao" and out[1] == "1"


def test_bn1_doi_phong_giu_noi_dung(pg):  # noqa: F811
    doc = "reset role; select noi_dung || '|' || dia_diem || '|' || so_phut from public.club_session_log; "
    out = _goi(pg, "c1", _ghi_buoi("Luyện tập", "Phòng 2", "90", lui=-1) + _phong() + _phong() + doc + DEM)
    assert _kq(out[1])["data"]["da_gui"] is True and _kq(out[2])["data"]["da_gui"] is False
    assert out[3] == "Luyện tập|Phòng B1|90" and out[4:] == ["0", "1"]


@pytest.mark.parametrize("phong", ["", "   ", "x" * 121])
def test_bn1_phong_sai(pg, phong):  # noqa: F811
    assert _ma(_kq(_goi(pg, "c1", _phong(phong))[0])) == "du_lieu_sai"


def test_bn1_khong_doi_phong_buoi_da_nghi(pg):  # noqa: F811
    out = _goi(pg, "c1", _nghi() + _phong() + DEM)
    assert _ma(_kq(out[1])) == "buoi_da_nghi" and out[2:] == ["1", "1"]


def test_bn1_buoi_nghi_khong_diem_danh_duoc(pg):  # noqa: F811
    out = _goi(pg, "c1", _nghi(lech=0) + _diem() + "reset role; select count(*) from public.attendance_session;")
    assert _ma(_kq(out[1])) == "buoi_da_nghi" and out[2] == "0"


def test_bn1_ban_can_su_cung_khong_diem_danh_duoc(pg):  # noqa: F811
    nghi = "insert into public.club_buoi_nghi (term_id, club_id, ngay) values ('%s', '%s', %s); " % (TD, LD, HN)
    out = _goi(pg, "s1", _ho("vang") + "reset role; select count(*) from public.attendance_session;", them=BO_NHIEM + nghi)
    assert _ma(_kq(out[0])) == "buoi_da_nghi" and out[1] == "0"


@pytest.mark.parametrize("goi", [_nghi, _mo, _phong])
def test_bn1_chi_doc(pg, goi):  # noqa: F811
    assert _ma(_kq(_goi(pg, "c1", goi(), them=BAT_CHI_DOC)[0])) == "che_do_chi_doc"


def test_bn1_nhat_ky_co_nghi(pg):  # noqa: F811
    out = _goi(pg, "c1", _nghi() + "select public.nhat_ky_buoi('%s')::text;" % LD)
    assert [x["ly_do"] for x in _kq(out[1])["data"]["nghi"]] == ["Thi giữa kỳ"]


LICH = ("insert into public.term_calendar (term_id, org_id, tu, den) select id, org_id, current_date - 30, current_date + 60 "
        "from public.term where id = '%(td)s'; "
        "insert into public.day_time (day_id, term_id, thu) select id, term_id, 1 from public.session_day where term_id = '%(td)s'; "
        % {"td": TD})
HAI_CLB_NGHI = ("insert into public.club_buoi_nghi (term_id, club_id, ngay, ly_do) values "
                "('%(td)s', '%(ld)s', %(hn)s - 1, 'cu'), ('%(td)s', '%(ld)s', %(hn)s + 1, 'LD nghi'), "
                "('%(td)s', '%(fd)s', %(hn)s + 2, 'FD nghi'); " % {"td": TD, "ld": LD, "fd": FD, "hn": HN})


@pytest.mark.parametrize("actor,clb,ly_do", [("s1", LD, "LD nghi"), ("s2", FD, "FD nghi"), ("c1", LD, "LD nghi")])
def test_bn1_lich_chi_clb_cua_minh_tu_hom_nay(pg, actor, clb, ly_do):  # noqa: F811
    out = _goi(pg, actor, "select public.lich_cua_toi('%s')::text;" % TD, them=LICH + HAI_CLB_NGHI)
    muc = _kq(out[0])["data"]["muc"]
    assert [(m["club_id"], [n["ly_do"] for n in m["nghi"]]) for m in muc] == [(clb, [ly_do])]


def test_bn1_lich_khong_co_buoi_nghi(pg):  # noqa: F811
    out = _goi(pg, "s1", "select public.lich_cua_toi('%s')::text;" % TD, them=LICH)
    assert [m["nghi"] for m in _kq(out[0])["data"]["muc"]] == [[]]


def test_bn1_bang_dong(pg):  # noqa: F811
    rc, _, err = _as(pg, "c1", "", "select * from public.club_buoi_nghi; ")
    assert rc != 0 and "permission denied" in err


def test_bn1_doi_vai_giua_chung(pg):  # noqa: F811
    """Người ngoài không mở lại được buổi giáo viên đã báo nghỉ."""
    out = _goi(pg, "c1", _nghi() + _doi("s1") + _mo() + DEM)
    assert _ma(_kq(out[1])) == "khong_du_quyen" and out[2] == "1"


def test_bn1_migration_chay_lai_duoc(pg):  # noqa: F811
    f, = glob.glob(os.path.join(NEON, "migrations", "*_bn1_nghi_buoi.sql"))
    rc, _, err = pg.psql(open(f, encoding="utf-8").read(), migration=True)
    assert rc == 0, err


def test_bn1_nhat_ky_co_lich_va_so_em_nhan(pg):  # noqa: F811
    doc = "select public.nhat_ky_buoi('%s')::text;" % LD
    d = _kq(_goi(pg, "c1", doc, them=LICH)[0])["data"]
    assert d["so_nhan"] == 1 and d["lich"]["thu"] == 1 and sorted(d["lich"]) == ["den", "ket_thuc", "thu", "tu"]
    assert _kq(_goi(pg, "c1", doc)[0])["data"]["lich"] is None


@pytest.mark.parametrize("lech,ma", [(-121, "ngay_buoi_sai"), (-120, None), (120, None), (121, "ngay_buoi_sai")])
def test_bn1_cua_so_mo_lai(pg, lech, ma):  # noqa: F811
    d = _kq(_goi(pg, "c1", _mo(lech=lech))[0])
    assert (d["ok"] if ma is None else _ma(d) == ma), d
