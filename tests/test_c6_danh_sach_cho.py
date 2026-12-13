# -*- coding: utf-8 -*-
"""C6: lời mời từ danh sách chờ (48 giờ nhận / từ chối), trả chỗ, hết hạn, mời lại.

Fixture C1: học kỳ TD (O1), lần xếp đã chọn: s1 vào LD (LIMITED), s2 vào FD (FREE).
Ở đây LD có sức chứa 1 và s2 đứng số 1 trong danh sách chờ LD (nguyện vọng 1), FD là nguyện vọng 2.
Mỗi lần thử nằm trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, MOI, MS, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD, LD, FD, DD = G["TD"], G["LD"], G["FD"], G["dD"]
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
PHA = "update public.term set phase = '%s' where id = '%s'; "
CHO_S2 = ("update public.allocation_result set rank = 2, lines = jsonb_build_array("
          "jsonb_build_object('club_id', '%s', 'rank', 1, 'outcome', 'waitlist', 'waitlist_pos', 1), "
          "jsonb_build_object('club_id', '%s', 'rank', 2, 'outcome', 'placed')) "
          "where membership_id = %s; " % (LD, FD, MS % U["s2"]))
LD1 = "update public.club set capacity = 1 where id = '%s'; " % LD
LOI_MOI = "(select id from public.seat_offer where membership_id = %s and club_id = '%s')" % (MS % U["s2"], LD)


def _san(pg, pha="PUBLISHED", them=""):  # noqa: F811
    return _lan(pg) + CHON + CHO_S2 + LD1 + (PHA % (pha, TD)) + them


def _chay(pg, actor, pre, body):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, body)
    assert rc == 0, err
    return out.splitlines()


def _j(dong):
    return json.loads(dong)


def _tra_cho(actor="s1"):
    return "select public.tra_cho('%s', '%s')::text; " % (TD, DD)


def _cho_cua(hs):
    return ("select coalesce(h.club_id::text, '-') from app.cho_hien_tai('%s') h where h.membership_id = %s and h.day_id = '%s'; "
            % (TD, MS % U[hs], DD))


TRANG = "select coalesce((select trang_thai from public.seat_offer where id = %s), '-'); " % LOI_MOI


def test_tra_cho_moi_nguoi_ke_tiep(pg):  # noqa: F811
    out = _chay(pg, "s1", _san(pg), _tra_cho() + "reset role; " + TRANG + _cho_cua("s1") +
                "select count(*) from public.notification where kind = 'moi_vao_clb' and user_id = '%s'; " % U["s2"] +
                "select extract(epoch from het_luc - created_at)::int from public.seat_offer where id = %s; " % LOI_MOI)
    assert _j(out[0])["ok"] and _j(out[0])["data"]["club_id"] == LD
    assert out[1:] == ["cho", "-", "1", str(48 * 3600)]


def test_nhan_loi_moi_doi_cho(pg):  # noqa: F811
    pre = _san(pg) + "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "  \
                     "perform public.tra_cho('%s', '%s'); end $x$; " % (U["s1"], TD, DD)
    out = _chay(pg, "s2", pre, "select public.tra_loi_loi_moi(%s, true)::text; reset role; " % LOI_MOI + TRANG + _cho_cua("s2") +
                "select count(*) from public.audit_log where action = 'loi_moi_nhan';")
    assert _j(out[0])["ok"] and _j(out[0])["data"]["trang_thai"] == "nhan"
    assert out[1:] == ["nhan", LD, "1"]


def test_tu_choi_giu_cho_cu(pg):  # noqa: F811
    pre = _san(pg) + "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "  \
                     "perform public.tra_cho('%s', '%s'); end $x$; " % (U["s1"], TD, DD)
    out = _chay(pg, "s2", pre, "select public.tra_loi_loi_moi(%s, false)::text; reset role; " % LOI_MOI + TRANG + _cho_cua("s2"))
    assert _j(out[0])["ok"]
    assert out[1:] == ["tu_choi", FD]


def test_khong_tra_loi_hai_lan(pg):  # noqa: F811
    pre = _san(pg) + "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "  \
                     "perform public.tra_cho('%s', '%s'); end $x$; " % (U["s1"], TD, DD)
    out = _chay(pg, "s2", pre, "select public.tra_loi_loi_moi(%s, false)::text; select public.tra_loi_loi_moi(%s, true)::text;"
                % (LOI_MOI, LOI_MOI))
    assert _j(out[0])["ok"] and _ma(_j(out[1])) == "loi_moi_da_dong"


def test_het_han_sau_48_gio(pg):  # noqa: F811
    pre = (_san(pg) + "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
           "perform public.tra_cho('%s', '%s'); end $x$; " % (U["s1"], TD, DD) +
           "set local session_replication_role = replica; update public.seat_offer set het_luc = now() - interval '1 second'; set local session_replication_role = origin; ")
    out = _chay(pg, "s2", pre, "select public.tra_loi_loi_moi(%s, true)::text; reset role; " % LOI_MOI + TRANG + _cho_cua("s2"))
    kq = _j(out[0])
    assert _ma(kq) == "loi_moi_da_dong" and kq["errors"][0]["params"]["trang_thai"] == "het_han"
    assert out[1:] == ["het_han", FD]


def test_quet_cron_chi_service_role(pg):  # noqa: F811
    pre = (_san(pg) + "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
           "perform public.tra_cho('%s', '%s'); end $x$; " % (U["s1"], TD, DD) +
           "set local session_replication_role = replica; update public.seat_offer set het_luc = now() - interval '1 second'; set local session_replication_role = origin; ")
    out = _chay(pg, "a1", pre, "reset role; set local role service_role; select public.quet_loi_moi()::text; reset role; " + TRANG)
    assert _j(out[0])["data"]["clb_het_han"] == 1 and out[1] == "het_han"
    rc, _, err = _as(pg, "a1", pre, "select public.quet_loi_moi();")
    assert rc != 0 and "permission denied" in err


def test_admin_tang_suc_chua_roi_moi(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg, them="update public.club set capacity = 2 where id = '%s'; " % LD),
                "select public.moi_tiep_theo('%s')::text; select public.moi_tiep_theo('%s')::text; reset role; " % (LD, LD) + TRANG)
    assert _j(out[0])["data"]["da_moi"] == 1 and _j(out[1])["data"]["da_moi"] == 0
    assert out[2] == "cho"


def test_het_cho_thi_khong_moi(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg), "select public.moi_tiep_theo('%s')::text; reset role; " % LD + TRANG)
    assert _j(out[0])["data"]["da_moi"] == 0 and out[1] == "-"


def test_tong_quan_cho(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg), "select public.tong_quan_cho('%s')::text;" % TD)
    kq = _j(out[0])
    ld = [c for c in kq["data"] if c["club_id"] == LD]
    assert kq["ok"] and ld == [{"club_id": LD, "name": "LD", "day_id": DD, "capacity": 1,
                                "dang_giu": 1, "moi_mo": 0, "da_nhan": 0, "cho_xep": 1}]
    assert FD not in {c["club_id"] for c in kq["data"]}  # CLB tự do không có danh sách chờ


@pytest.mark.parametrize("actor", ["c1", "s1", "p1", "a2", "o1", "x1"])
def test_nguoi_khac_khong_quan_ly(pg, actor):  # noqa: F811
    out = _chay(pg, actor, _san(pg), "select public.tong_quan_cho('%s')::text; select public.moi_tiep_theo('%s')::text;" % (TD, LD))
    assert _ma(_j(out[0])) == "khong_du_quyen" and _ma(_j(out[1])) == "khong_du_quyen"


@pytest.mark.parametrize("actor", ["s1", "a1", "p1", "s3"])
def test_chi_chu_loi_moi_tra_loi(pg, actor):  # noqa: F811
    pre = _san(pg) + "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "  \
                     "perform public.tra_cho('%s', '%s'); end $x$; " % (U["s1"], TD, DD)
    out = _chay(pg, actor, pre, "select public.tra_loi_loi_moi(%s, true)::text; reset role; " % LOI_MOI + TRANG)
    assert _ma(_j(out[0])) == "khong_du_quyen" and out[1] == "cho"


def test_tra_cho_khi_khong_co_cho(pg):  # noqa: F811
    out = _chay(pg, "s1", _san(pg), _tra_cho() + _tra_cho())
    assert _j(out[0])["ok"] and _ma(_j(out[1])) == "khong_co_cho_de_tra"


@pytest.mark.parametrize("actor", ["a1", "p1", "s3", "o1"])
def test_tra_cho_chi_hoc_sinh_cua_ky(pg, actor):  # noqa: F811
    assert _ma(_j(_chay(pg, actor, _san(pg), _tra_cho())[0])) == "khong_du_quyen"


@pytest.mark.parametrize("pha", ["ALLOCATED", "ARCHIVED"])
def test_ngoai_giai_doan(pg, pha):  # noqa: F811
    out = _chay(pg, "s1", _san(pg, pha), _tra_cho() + "reset role; select count(*) from public.placement_change;")
    assert _ma(_j(out[0])) == "sai_giai_doan_cho" and out[1] == "0"


def test_che_do_chi_doc(pg):  # noqa: F811
    out = _chay(pg, "s1", _san(pg, them=BAT_CHI_DOC), _tra_cho())
    assert _ma(_j(out[0])) == "che_do_chi_doc"


def test_khong_ghi_truc_tiep(pg):  # noqa: F811
    for bang in ("seat_offer", "placement_change"):
        rc, _, err = _as(pg, "s2", _san(pg), "delete from public.%s;" % bang)
        assert rc != 0 and "permission denied" in err


def test_hoc_sinh_chi_thay_loi_moi_cua_minh(pg):  # noqa: F811
    pre = _san(pg) + "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "  \
                     "perform public.tra_cho('%s', '%s'); end $x$; " % (U["s1"], TD, DD)
    dem = "select count(*) from public.seat_offer; select count(*) from public.placement_change;"
    assert _chay(pg, "s2", pre, dem) == ["1", "0"]
    assert _chay(pg, "s1", pre, dem) == ["0", "1"]
    assert _chay(pg, "a1", pre, dem) == ["1", "1"]
    assert _chay(pg, "a2", pre, dem) == ["0", "0"]


def test_danh_sach_dung_cho_hien_tai(pg):  # noqa: F811
    pre = _san(pg) + "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "  \
                     "perform public.tra_cho('%s', '%s'); perform set_config('request.jwt.claim.sub', '%s', true); "  \
                     "perform public.tra_loi_loi_moi(%s, true); end $x$; " % (U["s1"], TD, DD, U["s2"], LOI_MOI)
    kq = _j(_chay(pg, "a1", pre, "select public.danh_sach_xep('%s')::text;" % TD)[0])
    assert sorted(h["club_id"] or "-" for h in kq["data"]["hoc_sinh"]) == sorted(["-", LD])  # s1 đã trả chỗ, s2 vào LD
