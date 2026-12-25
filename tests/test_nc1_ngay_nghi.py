# -*- coding: utf-8 -*-
"""NC1: quản trị trường nhập ngày nghỉ một lần, mọi câu lạc bộ cùng nghỉ.

Fixture C1: học kỳ TD (PUBLISHED). s1 giữ chỗ ở LD (c1 phụ trách), s2 ở FD. Mỗi lần thử nằm trong BEGIN ... ROLLBACK.
Lịch thử: mọi buổi vào đúng thứ của HÔM NAY, từ 30 ngày trước tới 90 ngày sau. Dữ liệu MÔ PHỎNG.
"""
import glob
import os

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, _ma  # noqa: F401
from test_w2_rls import NEON, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_ql3_6_cong_cu_clb import BO_NHIEM, HN, ORG, _doi, _goi, _ho, _kq, _ms

TD, LD, FD = G["TD"], G["LD"], G["FD"]

LICH = ("insert into public.term_calendar (term_id, org_id, tu, den) values ('%(td)s', %(org)s, %(hn)s - 30, %(hn)s + 90); "
        "insert into public.day_time (day_id, term_id, thu) "
        "select id, term_id, extract(isodow from %(hn)s) from public.session_day where term_id = '%(td)s'; "
        % {"td": TD, "org": ORG, "hn": HN})
MA_ID = ("create function pg_temp.nn(t text) returns uuid language sql security definer as "
         "$f$ select id from public.term_ngay_nghi where ten = t $f$; grant execute on function pg_temp.nn(text) to public; ")
NEN = LICH + MA_ID


def _them(tu=1, den=14, ten="Nghỉ Tết", term=TD):
    return "select public.them_ngay_nghi('%s', '%s', %s + %d, %s + %d)::text; " % (term, ten, HN, tu, HN, den)


def _xoa(ten="Nghỉ Tết"):
    return "select public.xoa_ngay_nghi(pg_temp.nn('%s'))::text; " % ten


def _bao(ten="Nghỉ Tết"):
    return "select public.bao_ngay_nghi(pg_temp.nn('%s'))::text; " % ten


def _cu(tu, den, ten="Nghỉ Tết", bao=False):
    """Đợt có sẵn (kể cả đã bắt đầu), chèn bằng quyền chủ bảng."""
    return ("insert into public.term_ngay_nghi (term_id, ten, tu, den, da_bao_luc) values ('%s', '%s', %s + %d, %s + %d, %s); "
            % (TD, ten, HN, tu, HN, den, "now()" if bao else "null"))


def _diem(lui=0):
    return ("select public.diem_danh('%s', %s - %d, jsonb_build_array(jsonb_build_object('membership_id', %s, 'trang_thai', 'co_mat')))::text; "
            % (LD, HN, lui, _ms("s1")))


LICH_HK = "select public.lich_hoc_ky('%s')::text; " % TD
LICH_TOI = "select public.lich_cua_toi('%s')::text; " % TD
NHAT_KY = "select public.nhat_ky_buoi('%s')::text; " % LD
DOT = "reset role; select count(*) from public.term_ngay_nghi; "
TIN = "reset role; select coalesce(string_agg(kind || ':' || user_id || ':' || (payload ->> 'vai'), ' ' order by user_id), '') from public.notification where kind like 'ngay_nghi%'; "


def _nhan(dong):
    return sorted(x.split(":")[1] for x in dong.split())


# ------------------------------------------------------------------ quyền
@pytest.mark.parametrize("actor", ["a1", "z1"])
def test_nc1_admin_them_khong_gui_gi(pg, actor):  # noqa: F811
    out = _goi(pg, actor, _them() + DOT + TIN, them=NEN)
    assert _kq(out[0])["ok"], out[0]
    assert out[1] == "1" and out[2:] in ([], [""])


@pytest.mark.parametrize("actor", ["c1", "s1", "p1", "a2", "o1", "x1"])
def test_nc1_nguoi_khac(pg, actor):  # noqa: F811
    cu = NEN + _cu(1, 3)
    out = _goi(pg, actor, _them(ten="x") + _xoa() + _bao() + DOT + TIN, them=cu)
    assert [_ma(_kq(x)) for x in out[:3]] == ["khong_du_quyen"] * 3 and out[3] == "1" and out[4:] in ([], [""])


def test_nc1_an_danh(pg):  # noqa: F811
    for goi in (_them(), "select public.xoa_ngay_nghi('%s');" % TD, "select public.bao_ngay_nghi('%s');" % TD):
        rc, _, err = pg.psql("begin; set local role anonymous; %s rollback;" % goi)
        assert rc != 0 and "permission denied" in err, goi


@pytest.mark.parametrize("sql", ["select * from public.term_ngay_nghi;",
                                 "select * from app.ngay_nghi_clb('%s', null, null);" % LD,
                                 "select * from app.ngay_nghi_nguoi('%s', current_date, current_date);" % TD])
def test_nc1_bang_va_ham_phu_dong(pg, sql):  # noqa: F811
    rc, _, err = _as(pg, "a1", "", sql)
    assert rc != 0 and "permission denied" in err


@pytest.mark.parametrize("pha,duoc", [("SETUP", True), ("OPEN", True), ("ALLOCATED", True), ("PUBLISHED", True),
                                      ("MONITORING", True), ("ARCHIVED", False)])
def test_nc1_them_xoa_theo_pha(pg, pha, duoc):  # noqa: F811
    out = _goi(pg, "a1", _them() + _xoa(), pha=pha, them=NEN + ("" if duoc else _cu(1, 3, ten="Nghỉ Tết")))
    if duoc:
        assert _kq(out[0])["ok"] and _kq(out[1])["ok"], out
    else:
        assert [_ma(_kq(x)) for x in out] == ["sai_giai_doan_cho"] * 2


@pytest.mark.parametrize("pha,duoc", [("CLOSED", False), ("ALLOCATED", False), ("PUBLISHED", True), ("APPEAL", True),
                                      ("MONITORING", True), ("ARCHIVED", False)])
def test_nc1_gui_theo_pha(pg, pha, duoc):  # noqa: F811
    d = _kq(_goi(pg, "a1", _bao(), pha=pha, them=NEN + _cu(1, 14))[0])
    assert (d["ok"] if duoc else _ma(d) == "sai_giai_doan_cho"), d


@pytest.mark.parametrize("goi", [_them(), _xoa(), _bao()])
def test_nc1_chi_doc(pg, goi):  # noqa: F811
    out = _goi(pg, "a1", goi, them=NEN + _cu(1, 3) + BAT_CHI_DOC)
    assert _ma(_kq(out[0])) == "che_do_chi_doc"


# ------------------------------------------------------------------ giới hạn
@pytest.mark.parametrize("tu,den,ten,ma", [
    (1, 60, "a", None), (1, 61, "a", "ngay_nghi_sai"), (3, 2, "a", "ngay_nghi_sai"), (-5, -1, "a", "ngay_nghi_sai"),
    (-5, 0, "a", None), (80, 91, "a", "ngay_nghi_ngoai_lich"), (-31, 1, "a", "ngay_nghi_ngoai_lich"),
    (1, 1, "", "ten_ngay_nghi_sai"), (1, 1, "   ", "ten_ngay_nghi_sai"), (1, 1, "x" * 101, "ten_ngay_nghi_sai"),
    (1, 1, "x" * 100, None),
])
def test_nc1_kiem_dau_vao(pg, tu, den, ten, ma):  # noqa: F811
    d = _kq(_goi(pg, "a1", _them(tu, den, ten), them=NEN)[0])
    assert (d["ok"] if ma is None else _ma(d) == ma), d


def test_nc1_chua_dat_lich_thi_khong_gioi_han_khoang(pg):  # noqa: F811
    assert _kq(_goi(pg, "a1", _them(200, 210), them=MA_ID)[0])["ok"]


def test_nc1_toi_da_30_dot_va_bam_hai_lan(pg):  # noqa: F811
    du = NEN + "".join(_cu(i, i, ten="d%d" % i) for i in range(1, 30))
    out = _goi(pg, "a1", _them(40, 40, "them") + _them(40, 40, "them") + _them(41, 41, "thua") + DOT, them=du)
    assert _kq(out[0])["data"]["id"] == _kq(out[1])["data"]["id"]
    assert _ma(_kq(out[2])) == "qua_nhieu_ngay_nghi" and out[3] == "30"


# ------------------------------------------------------------------ mọi trang theo đó
def test_nc1_lich_cua_toi_chi_ngay_co_buoi(pg):  # noqa: F811
    for actor, clb in (("s1", LD), ("s2", FD), ("c1", LD)):
        out = _goi(pg, actor, LICH_TOI, them=NEN + _cu(0, 14))
        muc = _kq(out[0])["data"]["muc"]
        assert [m["club_id"] for m in muc] == [clb]
        assert [(n["ly_do"], n["chung"]) for n in muc[0]["nghi"]] == [("Nghỉ Tết", True)] * 3, actor


def test_nc1_chong_nhau_dem_mot_lan_truong_thang_clb(pg):  # noqa: F811
    cu = (NEN + _cu(7, 7, ten="A") + _cu(7, 14, ten="B") +
          "insert into public.club_buoi_nghi (term_id, club_id, ngay, ly_do) values "
          "('%s', '%s', %s + 7, 'clb'), ('%s', '%s', %s + 21, 'clb');" % (TD, LD, HN, TD, LD, HN))
    muc = _kq(_goi(pg, "s1", LICH_TOI, them=cu)[0])["data"]["muc"][0]
    assert [(n["ly_do"], n["chung"]) for n in muc["nghi"]] == [("A", True), ("B", True), ("clb", False)]


def test_nc1_nhat_ky_co_moi_ngay_nghi(pg):  # noqa: F811
    d = _kq(_goi(pg, "c1", NHAT_KY, them=NEN + _cu(1, 3))[0])["data"]
    assert [(n["ly_do"], n["chung"]) for n in d["nghi"]] == [("Nghỉ Tết", True)] * 3


@pytest.mark.parametrize("actor,goi,them", [("c1", _diem(), ""), ("s1", _ho(), BO_NHIEM)])
def test_nc1_khong_diem_danh_ngay_nghi_chung(pg, actor, goi, them):  # noqa: F811
    out = _goi(pg, actor, goi + "reset role; select count(*) from public.attendance_session;", them=NEN + them + _cu(0, 2))
    assert _ma(_kq(out[0])) == "buoi_da_nghi" and out[1] == "0"


def test_nc1_da_diem_danh_thi_khong_tinh_la_nghi(pg):  # noqa: F811
    """Điểm danh trước, nhập ngày nghỉ sau: ngày đó vẫn là buổi có thật và còn sửa được điểm danh."""
    out = _goi(pg, "c1", _diem() + _doi("a1") + _them(0, 0) + _doi("c1") + NHAT_KY + _diem() + LICH_TOI, them=NEN)
    assert _kq(out[0])["ok"] and _kq(out[1])["ok"] and _kq(out[3])["ok"], out
    assert _kq(out[2])["data"]["nghi"] == [] and _kq(out[4])["data"]["muc"][0]["nghi"] == []


def test_nc1_giao_vien_khong_mo_lai_khong_doi_phong(pg):  # noqa: F811
    mo = "select public.mo_lai_buoi('%s', %s + 7, 't', 'n')::text; " % (LD, HN)
    ph = "select public.bao_doi_phong('%s', %s + 7, 'B1', 't', 'n')::text; " % (LD, HN)
    nghi = "select public.bao_nghi_buoi('%s', %s + 7, '', 't', 'n')::text; " % (LD, HN)
    dem = "reset role; select count(*) from public.club_buoi_nghi; select count(*) from public.club_notice; "
    out = _goi(pg, "c1", mo + ph + nghi + dem, them=NEN + _cu(1, 14))
    assert [_ma(_kq(x)) for x in out[:2]] == ["ngay_nghi_chung"] * 2
    assert _kq(out[2])["ok"] and _kq(out[2])["data"]["da_gui"] is False
    assert out[3:] == ["0", "0"]


def test_nc1_clb_da_bao_nghi_truoc_thi_van_khong_mo_lai_duoc(pg):  # noqa: F811
    nghi = "insert into public.club_buoi_nghi (term_id, club_id, ngay) values ('%s', '%s', %s + 7); " % (TD, LD, HN)
    mo = "select public.mo_lai_buoi('%s', %s + 7, 't', 'n')::text; " % (LD, HN)
    assert _ma(_kq(_goi(pg, "c1", mo, them=NEN + _cu(1, 14) + nghi)[0])) == "ngay_nghi_chung"


# ------------------------------------------------------------------ trang lịch của quản trị
def test_nc1_lich_hoc_ky_dem_buoi_va_nguoi(pg):  # noqa: F811
    d = _kq(_goi(pg, "a1", LICH_HK, them=NEN + _cu(1, 14) + _cu(1, 1, ten="trong"))[0])["data"]
    so_clb = _kq(_goi(pg, "a1", "reset role; select to_jsonb(count(*))::text from public.club c join public.day_time d "
                                "on d.day_id = c.day_id where c.term_id = '%s';" % TD, them=NEN)[0])
    assert d["giai_doan"] == "PUBLISHED" and d["hom_nay"]
    trong, tet = sorted(d["ngay_nghi"], key=lambda x: x["den"])
    assert (trong["so_buoi"], trong["so_nguoi"]) == (0, 0)
    # hai lần thứ của hôm nay trong 14 ngày tới; người nhận: s1, s2 và giáo viên c1
    assert (tet["ten"], tet["so_buoi"], tet["so_nguoi"], tet["da_bao"], tet["so_da_bao"]) == ("Nghỉ Tết", 2 * so_clb, 3, False, 0)


def test_nc1_lich_hoc_ky_khi_chua_co_lich(pg):  # noqa: F811
    d = _kq(_goi(pg, "a1", LICH_HK, them=MA_ID + _cu(1, 14))[0])["data"]
    assert [(x["so_buoi"], x["so_nguoi"]) for x in d["ngay_nghi"]] == [(0, 3)]


# ------------------------------------------------------------------ gửi tin
def test_nc1_gui_mot_lan_cho_nguoi_bi_anh_huong(pg):  # noqa: F811
    out = _goi(pg, "a1", _bao() + _bao() + TIN, them=NEN + _cu(1, 14))
    assert _kq(out[0])["data"] == {"da_gui": True, "so_nhan": 3}
    assert _kq(out[1])["data"] == {"da_gui": False, "so_nhan": 0}
    assert _nhan(out[2]) == sorted([U["s1"], U["s2"], U["c1"]])
    assert "ngay_nghi:%s:giao_vien" % U["c1"] in out[2] and "ngay_nghi:%s:hoc_sinh" % U["s1"] in out[2]


def test_nc1_clb_khong_co_buoi_trong_khoang_thi_khong_nhan(pg):  # noqa: F811
    """FD chuyển sang một buổi khác thứ: đợt nghỉ một ngày (đúng thứ của hôm nay) không tới s2."""
    khac = ("insert into public.session_day (id, term_id, label) values ('00000000-0000-0000-0000-00000000aa01', '%s', 'B khac'); "
            "insert into public.day_time (day_id, term_id, thu) values ('00000000-0000-0000-0000-00000000aa01', '%s', "
            "1 + (extract(isodow from %s)::int %% 7)); "
            "set local session_replication_role = replica; update public.club set day_id = '00000000-0000-0000-0000-00000000aa01' "
            "where id = '%s'; set local session_replication_role = origin; " % (TD, TD, HN, FD))
    out = _goi(pg, "a1", _bao() + TIN, them=NEN + khac + _cu(7, 7))
    assert _kq(out[0])["data"]["so_nhan"] == 2 and _nhan(out[1]) == sorted([U["s1"], U["c1"]])


def test_nc1_khong_co_ai_thi_chua_danh_dau(pg):  # noqa: F811
    dem = "reset role; select count(*) from public.term_ngay_nghi where da_bao_luc is not null;"
    out = _goi(pg, "a1", _bao() + dem, them=NEN + _cu(1, 1))
    assert _ma(_kq(out[0])) == "khong_co_nguoi_nhan" and out[1] == "0"


def test_nc1_dot_da_qua_khong_gui_khong_xoa(pg):  # noqa: F811
    out = _goi(pg, "a1", _bao() + _xoa() + DOT, them=NEN + _cu(-9, -2))
    assert [_ma(_kq(x)) for x in out[:2]] == ["ngay_nghi_da_qua"] * 2 and out[2] == "1"


# ------------------------------------------------------------------ gỡ
@pytest.mark.parametrize("tu", [0, 3])
def test_nc1_go_dot_chua_bat_dau_thi_xoa(pg, tu):  # noqa: F811
    out = _goi(pg, "a1", _xoa() + DOT + TIN, them=NEN + _cu(tu, tu + 7))
    assert _kq(out[0])["data"]["so_nhan"] == 0 and out[1] == "0" and out[2:] in ([], [""])


def test_nc1_go_dot_dang_nghi_giu_ngay_da_qua(pg):  # noqa: F811
    doc = "reset role; select (tu = %s - 7)::text || ' ' || (den = %s - 1)::text from public.term_ngay_nghi; " % (HN, HN)
    out = _goi(pg, "a1", _bao() + _xoa() + doc + TIN + "reset role; select count(*) from public.notification "
               "where kind = 'ngay_nghi_huy' and payload ->> 'tu' = (%s)::text;" % HN, them=NEN + _cu(-7, 7))
    assert _kq(out[1])["data"]["so_nhan"] == 3 and out[2] == "true true"
    huy = [x for x in out[3].split() if x.startswith("ngay_nghi_huy:")]
    assert _nhan(" ".join(huy)) == sorted([U["s1"], U["s2"], U["c1"]]) and out[4] == "3"


def test_nc1_go_dot_chua_gui_thi_khong_bao(pg):  # noqa: F811
    out = _goi(pg, "a1", _xoa() + TIN, them=NEN + _cu(3, 9))
    assert _kq(out[0])["data"]["so_nhan"] == 0 and out[1:] in ([], [""])


def test_nc1_go_dot_con_bi_dot_khac_che_thi_khong_bao(pg):  # noqa: F811
    out = _goi(pg, "a1", _bao() + _xoa() + DOT, them=NEN + _cu(1, 7) + _cu(1, 9, ten="moi"))
    assert _kq(out[1])["data"]["so_nhan"] == 0 and out[2] == "1"


@pytest.mark.parametrize("khac,tu,den,mot_phan", [((1, 3), 4, 9, "false"), ((7, 9), 1, 6, "false"), ((4, 5), 1, 9, "true")])
def test_nc1_go_chi_bao_nhung_ngay_sinh_hoat_lai(pg, khac, tu, den, mot_phan):  # noqa: F811
    doc = ("reset role; select distinct (payload ->> 'tu') || ' ' || (payload ->> 'den') || ' ' || (payload ->> 'mot_phan') "
           "from public.notification where kind = 'ngay_nghi_huy'; select (%s + %d)::text || ' ' || (%s + %d)::text;" % (HN, tu, HN, den))
    out = _goi(pg, "a1", _bao() + _xoa() + doc, them=NEN + _cu(1, 9) + _cu(*khac, ten="khac"))
    assert out[2] == out[3] + " " + mot_phan, out


def test_nc1_giao_vien_het_tu_cach_thi_khong_nhan(pg):  # noqa: F811
    nghi = "update public.membership set status = 'left' where user_id = '%s' and role = 'club_staff'; " % U["c1"]
    out = _goi(pg, "a1", _bao() + TIN, them=NEN + _cu(1, 14) + nghi)
    assert _nhan(out[1]) == sorted([U["s1"], U["s2"]])


def test_nc1_nguoi_nhan_chi_tinh_ngay_con_lai(pg):  # noqa: F811
    """Đợt đã bắt đầu, buổi duy nhất trong đợt đã qua: không còn ai cần báo."""
    hom_qua = ("set local session_replication_role = replica; update public.day_time set thu = 1 + ((extract(isodow from %s)::int + 5) %% 7); "
               "set local session_replication_role = origin; " % HN)
    d = _kq(_goi(pg, "a1", _bao(), them=NEN + hom_qua + _cu(-1, 1))[0])
    assert _ma(d) == "khong_co_nguoi_nhan", d


# ------------------------------------------------------------------ QL1, chép học kỳ, chạy lại
def _ql1(them):
    return ("insert into public.audit_log (org_id, action, entity, entity_id, after, at) values (%s, 'chuyen_giai_doan', 'term', '%s', "
            "'{\"phase\": \"PUBLISHED\"}', now() - interval '20 days'); " % (ORG, TD)) + them


@pytest.mark.parametrize("them,co", [
    ("", True),
    (_cu(-10, -1), False),                       # 20 ngày, 10 ngày nghỉ chung: còn 10 < 14
    (_cu(-6, -1) + _cu(-6, -1, ten="trung"), True),       # hai đợt trùng nhau chỉ trừ 6: còn 14
    ("insert into public.club_buoi_nghi (term_id, club_id, ngay) "
     "select '%s', '%s', %s - g from generate_series(1, 7) g; " % (TD, LD, HN), False),
])
def test_nc1_ngay_nghi_khong_tinh_la_lau_chua_diem_danh(pg, them, co):  # noqa: F811
    d = _kq(_goi(pg, "a1", "select public.tinh_hinh_clb('%s')::text;" % TD, them=NEN + _ql1(them))[0])
    c = next(x for x in d["data"]["clb"] if x["id"] == LD)
    assert ("lau_chua_diem_danh" in c["co"]) is co and c["so_ngay"] == 20, c


def test_nc1_chep_hoc_ky_khong_chep_ngay_nghi(pg):  # noqa: F811
    out = _goi(pg, "a1", "select public.sao_chep_hoc_ky('%s', 'Hoc ky moi')::text; " % TD + DOT, them=NEN + _cu(1, 3))
    assert _kq(out[0])["ok"], out[0]
    assert out[1] == "1"


def test_nc1_migration_chay_lai_duoc(pg):  # noqa: F811
    f, = glob.glob(os.path.join(NEON, "migrations", "*_nc1_ngay_nghi.sql"))
    rc, _, err = pg.psql(open(f, encoding="utf-8").read(), migration=True)
    assert rc == 0, err
