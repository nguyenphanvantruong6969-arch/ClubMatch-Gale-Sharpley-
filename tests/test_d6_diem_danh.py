# -*- coding: utf-8 -*-
"""D6: điểm danh từng buổi CLB và trả chỗ sau 2 trong 3 buổi vắng không phép.

Fixture C1: học kỳ TD (O1), lần xếp đã chọn: s1 vào LD (c1 phụ trách LD), s2 vào FD. Học kỳ PUBLISHED.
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
HOM_NAY = "(now() at time zone 'Asia/Ho_Chi_Minh')::date"
S1 = MS % U["s1"]


S1L = [S1]


def _san(pg, pha="PUBLISHED", them=""):  # noqa: F811
    S1L[0] = _ms(pg, "s1")
    return _lan(pg) + CHON + (PHA % (pha, TD)) + them


def _chay(pg, actor, pre, body):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, body)
    assert rc == 0, err
    return out.splitlines()


def _ms(pg, hs):  # noqa: F811
    """id membership dạng chuỗi: giáo viên không đọc được membership của học sinh qua RLS nên không dùng truy vấn con."""
    return "'%s'::uuid" % _chay(pg, "a1", "", "reset role; select id from public.membership where user_id = '%s' and role = 'student';" % U[hs])[0]


def _dd(tt, ngay_lui=0, club=LD, ms=None):
    ms = ms or S1L[0]
    return ("select public.diem_danh('%s', %s - %d, jsonb_build_array(jsonb_build_object('membership_id', %s, 'trang_thai', '%s')))::text; "
            % (club, HOM_NAY, ngay_lui, ms, tt))


def _pre_dd(actor, *buoi):
    """SQL chạy trước: actor ghi các buổi (trạng thái, số ngày lùi)."""
    body = "".join("perform public.diem_danh('%s', %s - %d, jsonb_build_array(jsonb_build_object('membership_id', %s, 'trang_thai', '%s')));"
                   % (LD, HOM_NAY, lui, S1L[0], tt) for tt, lui in buoi)
    return "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); %s end $x$; " % (U[actor], body)




def _tra():
    return "select public.tra_cho_do_vang('%s', %s)::text; " % (LD, S1L[0])

CHO_S1 = "select coalesce(h.club_id::text, '-') from app.cho_hien_tai('%s') h where h.membership_id = %s; " % (TD, S1)


@pytest.mark.parametrize("actor", ["c1", "a1", "z1"])
def test_ghi_va_doc_diem_danh(pg, actor):  # noqa: F811
    out = _chay(pg, actor, _san(pg), _dd("co_mat") + _dd("vang") + "select public.diem_danh_clb('%s')::text;" % LD)
    assert json.loads(out[0])["ok"] and json.loads(out[1])["data"]["so_em"] == 1
    kq = json.loads(out[2])["data"]
    assert [h["vang_gan_day"] for h in kq["hoc_sinh"]] == [1]
    assert len(kq["buoi_gan_day"]) == 1 and list(kq["buoi_gan_day"][0]["diem"].values()) == ["vang"]


def test_vang_bao_hoc_sinh_mot_lan(pg):  # noqa: F811
    out = _chay(pg, "c1", _san(pg), _dd("vang") + _dd("vang") + _dd("co_mat") + _dd("vang") + "reset role; "
                "select count(*) from public.notification where kind = 'vang_canh_bao' and user_id = '%s';" % U["s1"])
    assert out[-1] == "2"  # vắng -> vắng (không báo lại) -> có mặt -> vắng (báo lại)


def test_hai_trong_ba_thi_tra_cho_duoc(pg):  # noqa: F811
    pre = _san(pg) + _pre_dd("c1", ("vang", 1), ("co_mat", 8), ("vang", 15))
    out = _chay(pg, "c1", pre, _tra() + "reset role; " + CHO_S1 +
                "select count(*) from public.notification where kind = 'tra_cho_vang'; "
                "select ly_do from public.placement_change; "
                "select count(*) from public.audit_log where action = 'tra_cho_do_vang';")
    assert json.loads(out[0])["data"]["vang_gan_day"] == 2
    assert out[1:] == ["-", "1", "vang", "1"]


def test_chi_tinh_ba_buoi_gan_nhat(pg):  # noqa: F811
    pre = _san(pg) + _pre_dd("c1", ("vang", 30), ("vang", 22), ("co_mat", 15), ("co_mat", 8), ("vang", 1))
    out = _chay(pg, "c1", pre, _tra())
    kq = json.loads(out[0])
    assert _ma(kq) == "chua_du_vang" and kq["errors"][0]["params"]["vang"] == 1


def test_vang_co_phep_khong_tinh(pg):  # noqa: F811
    pre = _san(pg) + _pre_dd("c1", ("vang_phep", 1), ("vang_phep", 8), ("vang", 15))
    assert _ma(json.loads(_chay(pg, "a1", pre, _tra())[0])) == "chua_du_vang"


def test_tra_cho_khi_da_roi_clb(pg):  # noqa: F811
    pre = _san(pg) + _pre_dd("c1", ("vang", 1), ("vang", 8)) + \
        "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); perform public.tra_cho('%s', '%s'); end $x$; " % (U["s1"], TD, DD)
    assert _ma(json.loads(_chay(pg, "c1", pre, _tra())[0])) == "khong_con_trong_clb"


def test_chi_em_dang_giu_cho(pg):  # noqa: F811
    out = _chay(pg, "c1", _san(pg), _dd("vang", ms=_ms(pg, "s2")) + "reset role; select count(*) from public.attendance_session;")
    assert _ma(json.loads(out[0])) == "du_lieu_sai" and out[1] == "0"


@pytest.mark.parametrize("lui", [-1, 121])
def test_ngay_sai(pg, lui):  # noqa: F811
    assert _ma(json.loads(_chay(pg, "c1", _san(pg), _dd("co_mat", lui))[0])) == "ngay_diem_danh_sai"


@pytest.mark.parametrize("marks", ["'[]'::jsonb", "'{}'::jsonb", "jsonb_build_array(jsonb_build_object('membership_id', 'x', 'trang_thai', 'vang'))",
                                   "jsonb_build_array(jsonb_build_object('membership_id', null, 'trang_thai', 'vang'))",
                                   "jsonb_build_array(jsonb_build_object('membership_id', {s1}, 'trang_thai', 'tre'))"])
def test_du_lieu_sai(pg, marks):  # noqa: F811
    pre = _san(pg)
    out = _chay(pg, "c1", pre, "select public.diem_danh('%s', %s, %s)::text;" % (LD, HOM_NAY, marks.replace("{s1}", S1L[0])))
    assert _ma(json.loads(out[0])) == "du_lieu_sai"


@pytest.mark.parametrize("actor", ["s1", "p1", "a2", "o1", "x1"])
def test_nguoi_khac_khong_diem_danh(pg, actor):  # noqa: F811
    out = _chay(pg, actor, _san(pg), _dd("vang") + "select public.diem_danh_clb('%s')::text; " % LD + _tra() +
                "select public.clb_diem_danh('%s')::text;" % TD)
    assert all(_ma(json.loads(x)) == "khong_du_quyen" for x in out)


def test_giao_vien_clb_khac_khong_diem_danh(pg):  # noqa: F811
    out = _chay(pg, "c1", _san(pg), _dd("co_mat", club=FD, ms=_ms(pg, "s2")))
    assert _ma(json.loads(out[0])) == "khong_du_quyen"


def test_danh_sach_clb_theo_pham_vi(pg):  # noqa: F811
    pre = _san(pg) + _pre_dd("c1", ("vang", 1), ("vang", 8))
    gv = json.loads(_chay(pg, "c1", pre, "select public.clb_diem_danh('%s')::text;" % TD)[0])["data"]["clb"]
    assert [(c["id"], c["so_em"], c["so_buoi"], c["can_xem"]) for c in gv] == [(LD, 1, 2, 1)]
    ad = json.loads(_chay(pg, "a1", pre, "select public.clb_diem_danh('%s')::text;" % TD)[0])["data"]["clb"]
    assert {LD, FD} <= {c["id"] for c in ad}


@pytest.mark.parametrize("pha", ["ALLOCATED", "ARCHIVED"])
def test_ngoai_giai_doan(pg, pha):  # noqa: F811
    assert _ma(json.loads(_chay(pg, "c1", _san(pg, pha), _dd("co_mat"))[0])) == "sai_giai_doan_cho"


def test_che_do_chi_doc(pg):  # noqa: F811
    assert _ma(json.loads(_chay(pg, "c1", _san(pg, them=BAT_CHI_DOC), _dd("co_mat"))[0])) == "che_do_chi_doc"


def test_ai_doc_duoc_diem_danh(pg):  # noqa: F811
    pre = _san(pg) + _pre_dd("c1", ("vang", 1))
    dem = "select count(*) from public.attendance_mark; select count(*) from public.attendance_session;"
    assert _chay(pg, "s1", pre, dem) == ["1", "1"]
    assert _chay(pg, "s2", pre, dem) == ["0", "0"]
    assert _chay(pg, "c1", pre, dem) == ["1", "1"]
    assert _chay(pg, "a1", pre, dem) == ["1", "1"]
    assert _chay(pg, "a2", pre, dem) == ["0", "0"]


def test_khong_ghi_truc_tiep(pg):  # noqa: F811
    for bang in ("attendance_session", "attendance_mark"):
        rc, _, err = _as(pg, "c1", _san(pg), "delete from public.%s;" % bang)
        assert rc != 0 and "permission denied" in err


def test_tra_cho_moi_nguoi_cho(pg):  # noqa: F811
    cho_s2 = ("update public.allocation_result set rank = 2, lines = jsonb_build_array("
              "jsonb_build_object('club_id', '%s', 'rank', 1, 'outcome', 'waitlist', 'waitlist_pos', 1)) where membership_id = %s; "
              "update public.club set capacity = 1 where id = '%s'; " % (LD, MS % U["s2"], LD))
    pre = _san(pg, them=cho_s2) + _pre_dd("c1", ("vang", 1), ("vang", 8))
    out = _chay(pg, "c1", pre, _tra() + "reset role; select count(*) from public.seat_offer where membership_id = %s and trang_thai = 'cho';"
                % (MS % U["s2"]))
    assert json.loads(out[0])["ok"] and out[1] == "1"
