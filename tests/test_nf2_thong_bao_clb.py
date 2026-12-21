# -*- coding: utf-8 -*-
"""NF2: thông báo một chiều của câu lạc bộ.

Fixture C1: học kỳ TD (O1), buổi dD, lần xếp đã chọn: s1 giữ chỗ LD (c1 là giáo viên LD), s2 ở FD.
Mỗi lần thử nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import json

from test_c1_phan_bo import BAT_CHI_DOC, MOI, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD, LD, FD = G["TD"], G["LD"], G["FD"]
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
PHA = "update public.term set phase = '%s' where id = '%s'; "


def _san(pg, pha="PUBLISHED", them=""):  # noqa: F811
    return _lan(pg) + CHON + (PHA % (pha, TD)) + them


def _dang(club=LD, td="Họp thứ Sáu", nd="Cả CLB họp ở phòng 204 lúc 15:00."):
    return "select public.dang_thong_bao_clb('%s', '%s', '%s')::text; " % (club, td.replace("'", "''"), nd.replace("'", "''"))


def _chay(pg, actor, pre, body):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, body)
    assert rc == 0, err
    return out.splitlines()


def _j(s):
    return json.loads(s)


def _ngam(actor, *bieu_thuc):
    """SQL chạy trong pre, không in gì: giả phiên `actor` rồi gọi các hàm."""
    return ("do $n$ begin perform set_config('request.jwt.claim.sub', '%s', true); %s end $n$; "
            % (U[actor], " ".join("perform %s;" % b for b in bieu_thuc)))


DANG = "public.dang_thong_bao_clb('%s', 'Họp thứ Sáu', 'Cả CLB họp ở phòng 204 lúc 15:00.')" % LD

DEM_TB = "select count(*) from public.club_notice; "
TB_CUA = "select count(*) from public.notification where kind = 'thong_bao_clb' and user_id = '%s'; "


def test_giao_vien_dang_va_em_giu_cho_nhan(pg):  # noqa: F811
    out = _chay(pg, "c1", _san(pg), _dang() + "reset role; " + DEM_TB + (TB_CUA % U["s1"]) + (TB_CUA % U["s2"]) +
                "select count(*) from public.audit_log where action = 'dang_thong_bao_clb'; ")
    kq = _j(out[0])
    assert kq["ok"] and kq["data"]["so_nhan"] == 1
    assert out[1:] == ["1", "1", "0", "1"]


def test_admin_dang_duoc_hoc_sinh_va_nguoi_ngoai_khong(pg):  # noqa: F811
    assert _j(_chay(pg, "a1", _san(pg), _dang())[0])["ok"]
    for actor in ("s1", "a2", "p1"):
        out = _chay(pg, actor, _san(pg), _dang() + "reset role; " + DEM_TB)
        assert _ma(_j(out[0])) == "khong_du_quyen", actor
        assert out[1] == "0"


def test_giao_vien_clb_khac_khong_dang_duoc(pg):  # noqa: F811
    out = _chay(pg, "c1", _san(pg), _dang(club=FD))
    assert _ma(_j(out[0])) == "khong_du_quyen"


def test_do_dai_giai_doan_chi_doc(pg):  # noqa: F811
    out = _chay(pg, "c1", _san(pg), _dang(td="  ") + _dang(nd="x" * 2001))
    assert [_ma(_j(x)) for x in out] == ["thong_bao_sai_do_dai"] * 2
    assert _ma(_j(_chay(pg, "c1", _san(pg, pha="ALLOCATED"), _dang())[0])) == "sai_giai_doan_cho"
    assert _ma(_j(_chay(pg, "c1", _san(pg, them=BAT_CHI_DOC), _dang())[0])) == "che_do_chi_doc"


def test_toi_da_10_thong_bao_24_gio(pg):  # noqa: F811
    out = _chay(pg, "c1", _san(pg), _dang() * 11)
    assert all(_j(x)["ok"] for x in out[:10])
    assert _ma(_j(out[10])) == "qua_nhieu_thong_bao"


def test_xoa_roi_dang_lai_van_tinh_vao_gioi_han(pg):  # noqa: F811
    xoa = "select public.xoa_thong_bao_clb((select id from public.club_notice limit 1))::text; "
    out = _chay(pg, "c1", _san(pg), (_dang() + xoa) * 10 + _dang())
    assert _ma(_j(out[-1])) == "qua_nhieu_thong_bao"


def test_em_vao_clb_sau_khong_thay_thong_bao_cu(pg):  # noqa: F811
    # s2 được admin chuyển vào LD SAU khi thông báo đã gửi: không thấy thông báo cũ; số đã xem vẫn tính trên 1 em nhận.
    pre = _san(pg, them=_ngam("c1", DANG) + _ngam(
        "a1", "public.doi_cho_tay('%s', (select id from public.membership where user_id = '%s' and role = 'student'), "
              "'%s', '%s', 'Chuyển để thử thông báo cũ.', null, false)" % (TD, U["s2"], G["dD"], LD)))
    out = _chay(pg, "s2", pre, "select public.thong_bao_clb_cua_toi('%s')::text; " % TD +
                "select public.da_xem_thong_bao_clb(array(select id from public.club_notice))::text; ")
    assert _j(out[0])["data"] == [] and _j(out[1])["data"]["da_xem"] == 0


def test_hoc_sinh_doc_va_danh_dau_da_xem(pg):  # noqa: F811
    pre = _san(pg, them=_ngam("c1", DANG))
    out = _chay(pg, "s1", pre, "select public.thong_bao_clb_cua_toi('%s')::text; " % TD)
    ds = _j(out[0])["data"]
    assert len(ds) == 1 and ds[0]["club_name"] == "LD" and ds[0]["da_xem"] is False
    out = _chay(pg, "s1", pre, "select public.da_xem_thong_bao_clb(array(select (payload ->> 'notice_id')::uuid from public.notification "
                "where kind = 'thong_bao_clb'))::text; " +
                "select public.thong_bao_clb_cua_toi('%s')::text; " % TD +
                "select count(*) from public.notification where kind = 'thong_bao_clb' and read_at is null; ")
    assert _j(out[0])["data"]["da_xem"] == 1 and _j(out[1])["data"][0]["da_xem"] is True and out[2] == "0"
    # s2 không được gửi: không thấy và không đánh dấu được
    out = _chay(pg, "s2", pre, "select public.thong_bao_clb_cua_toi('%s')::text; " % TD +
                "select public.da_xem_thong_bao_clb(array[(select id from public.club_notice limit 1)])::text; ")
    assert _j(out[0])["data"] == [] and _j(out[1])["data"]["da_xem"] == 0


def test_quan_ly_thay_so_da_xem(pg):  # noqa: F811
    pre = _san(pg, them=_ngam("c1", DANG) + _ngam("s1", "public.da_xem_thong_bao_clb(array(select id from public.club_notice))"))
    out = _chay(pg, "c1", pre, "select public.thong_bao_clb_quan_ly('%s')::text; " % LD)
    d = _j(out[0])["data"]
    assert d["clb"]["so_em"] == 1 and d["thong_bao"][0]["so_nhan"] == 1 and d["thong_bao"][0]["da_xem"] == 1
    assert d["thong_bao"][0]["cua_toi"] is True and d["thong_bao"][0]["xoa_duoc"] is True
    d = _j(_chay(pg, "a1", pre, "select public.thong_bao_clb_quan_ly('%s')::text; " % LD)[0])["data"]
    assert d["thong_bao"][0]["cua_toi"] is False and d["thong_bao"][0]["xoa_duoc"] is True
    for actor in ("s1", "a2"):
        assert _ma(_j(_chay(pg, actor, pre, "select public.thong_bao_clb_quan_ly('%s')::text; " % LD)[0])) == "khong_du_quyen"


def test_xoa_boi_nguoi_dang_hoac_admin(pg):  # noqa: F811
    pre = _san(pg, them=_ngam("c1", DANG))
    xoa = "select public.xoa_thong_bao_clb((select id from public.club_notice limit 1))::text; "
    assert _ma(_j(_chay(pg, "s1", pre, xoa)[0])) == "khong_du_quyen"
    for actor in ("c1", "a1"):
        out = _chay(pg, actor, pre, xoa + "reset role; " + DEM_TB + (TB_CUA % U["s1"]))
        assert _j(out[0])["ok"] and out[1:] == ["0", "0"], actor


def test_bang_khong_ghi_thang_va_hoc_sinh_khong_doc_bang(pg):  # noqa: F811
    pre = _san(pg, them=_ngam("c1", DANG))
    out = _chay(pg, "s1", pre, "select count(*) from public.club_notice; ")
    assert out[-1] == "0"
    rc, _, _ = _as(pg, "c1", pre, "insert into public.club_notice (club_id, term_id, org_id, tieu_de, noi_dung) "
                   "values ('%s', '%s', (select org_id from public.term where id = '%s'), 'a', 'b');" % (LD, TD, TD))
    assert rc != 0
