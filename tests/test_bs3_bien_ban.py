# -*- coding: utf-8 -*-
"""BS3: biên bản bốc thăm (bien_ban_boc_tham) và phiếu giải trình (phieu_giai_trinh).

Fixture C1 + B1: học kỳ TD (O1), lần xếp: s1 vào LD (hạng 1), s2 vào FD (CLB tự do); s1 lớp 10A1, s2 lớp 10A2;
c1 phụ trách LD; h1 chủ nhiệm (sau GAN lớp 10A1). Mỗi lần thử nằm trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_b1_chu_nhiem import GAN, du_lieu_b1  # noqa: F401
from test_c1_phan_bo import MOI, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD = G["TD"]
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
PHA = "update public.term set phase = '%s' where id = '%s'; "
# Dòng lý do: s1 có LD (vào, bốc thăm) và FD (không vào); s2 chỉ có FD.
LINES_S1 = ("update public.allocation_result set lines = jsonb_build_array("
            "jsonb_build_object('club_id', '%s', 'rank', 1, 'outcome', 'ACCEPTED', 'reason', 'LOTTERY', 'waitlist_pos', null, "
            "'cut_score', null, 'diem_em', 10, 'n_hoa', 3, 'k_cho', 2), "
            "jsonb_build_object('club_id', '%s', 'rank', 2, 'outcome', 'REJECTED', 'reason', 'SCORE', 'waitlist_pos', null, "
            "'cut_score', 12, 'diem_em', 9, 'n_hoa', null, 'k_cho', null)) "
            "where membership_id = (select id from public.membership where user_id = '%s' and role = 'student') and club_id = '%s'; ")


def _cong_bo(pg, them=""):  # noqa: F811
    lines = LINES_S1 % (G["LD"], G["FD"], U["s1"], G["LD"])
    return _lan(pg) + CHON + lines + (PHA % ("PUBLISHED", TD)) + them


def _bb(pg, actor, pre, run=""):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, "select public.bien_ban_boc_tham('%s'%s)::text;" % (TD, run))
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def _gt(pg, actor, pre, ms=""):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, "select public.phieu_giai_trinh('%s'%s)::text;" % (TD, ms))
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def _ten(kq):
    return sorted(p["ma"] or p["lop"] for p in kq["data"]["phieu"])


# ------------------------------------------------------------------ biên bản bốc thăm
@pytest.mark.parametrize("actor", ["a1", "z1"])
def test_bien_ban_admin_thay_hat_giong_va_dem(pg, actor):  # noqa: F811
    kq = _bb(pg, actor, _cong_bo(pg))
    assert kq["ok"]
    d = kq["data"]
    assert isinstance(d["run"]["seed"], int) and d["run"]["seed"] >= 0
    assert len(d["run"]["input_hash"]) == 64 and len(d["run"]["result_hash"]) == 64
    assert d["khoa_luc"] is not None and d["so_lan_xep"] == 1
    assert d["tong"]["n"] == 2 and d["tong"]["so_em"] == 2
    assert d["tong"]["cham_boc_tham"] == 1 and d["tong"]["vao_nho_boc_tham"] == 1
    assert d["term"]["org"]


def test_bien_ban_khong_lo_so_boc_tham_tung_em(pg):  # noqa: F811
    d = _bb(pg, "a1", _cong_bo(pg))["data"]
    assert "lottery_no" not in json.dumps(d)


def test_bien_ban_chon_lan_khac(pg):  # noqa: F811
    kq = _bb(pg, "a1", _lan(pg, 2) + CHON, ", (select id from public.allocation_run order by created_at asc limit 1)")
    assert kq["ok"] and kq["data"]["run"]["chosen_at"] is None and kq["data"]["so_lan_xep"] == 2


def test_bien_ban_chua_chon_lan_xep(pg):  # noqa: F811
    assert _ma(_bb(pg, "a1", _lan(pg))) == "chua_chon_lan_xep"


@pytest.mark.parametrize("actor", ["s1", "c1", "p1", "o1", "a2", "x1"])
def test_bien_ban_nguoi_khac_khong_xem(pg, actor):  # noqa: F811
    assert _ma(_bb(pg, actor, _cong_bo(pg, GAN))) == "khong_du_quyen"


def test_bien_ban_anon_va_lan_xep_cua_hoc_ky_khac(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", "select public.bien_ban_boc_tham('%s');" % TD)
    assert rc != 0
    kq = _bb(pg, "a1", _cong_bo(pg), ", gen_random_uuid()")
    assert _ma(kq) == "chua_chon_lan_xep"


# ------------------------------------------------------------------ phiếu giải trình
def test_admin_thay_moi_phieu(pg):  # noqa: F811
    kq = _gt(pg, "a1", _cong_bo(pg))
    assert kq["ok"] and kq["data"]["pham_vi"] == "admin" and len(kq["data"]["phieu"]) == 2
    assert "lottery_no" not in json.dumps(kq)


def test_hoc_sinh_chi_thay_phieu_cua_minh(pg):  # noqa: F811
    kq = _gt(pg, "s1", _cong_bo(pg))
    assert kq["ok"] and len(kq["data"]["phieu"]) == 1 and kq["data"]["phieu"][0]["lop"] == "10A1"
    dong = [d for d in kq["data"]["phieu"][0]["dong"] if d["club_id"] == G["LD"]][0]
    assert {l["reason"] for l in dong["lines"]} == {"LOTTERY", "SCORE"}
    assert dong["lines"][0]["rank"] == 1 and dong["lines"][0]["n_hoa"] == 3


def test_hoc_sinh_khong_xin_duoc_phieu_nguoi_khac(pg):  # noqa: F811
    # id của s2 lấy bằng quyền chủ sở hữu (s1 không đọc được membership của s2) rồi đưa qua tham số phiên.
    pre = _cong_bo(pg) + ("select set_config('bs3.ms2', (select id::text from public.membership where user_id = '%s' and role = 'student'), true); " % U["s2"])
    kq = _gt(pg, "s1", pre, ", current_setting('bs3.ms2')::uuid")
    assert kq["ok"] and kq["data"]["phieu"] == []


def test_giao_vien_clb_chi_thay_dong_cua_clb_minh(pg):  # noqa: F811
    kq = _gt(pg, "c1", _cong_bo(pg))
    assert kq["ok"] and kq["data"]["pham_vi"] == "han_che" and len(kq["data"]["phieu"]) == 1
    cac_dong = [l for d in kq["data"]["phieu"][0]["dong"] for l in d["lines"]]
    assert cac_dong and {l["club_id"] for l in cac_dong} == {G["LD"]}


def test_chu_nhiem_chi_thay_lop_minh(pg):  # noqa: F811
    kq = _gt(pg, "h1", _cong_bo(pg, GAN))
    assert kq["ok"] and [p["lop"] for p in kq["data"]["phieu"]] == ["10A1"]
    cac_dong = [l for d in kq["data"]["phieu"][0]["dong"] for l in d["lines"]]
    assert {l["club_id"] for l in cac_dong} == {G["LD"], G["FD"]}


def test_chu_nhiem_chua_gan_lop(pg):  # noqa: F811
    assert _ma(_gt(pg, "h1", _cong_bo(pg))) == "khong_du_quyen"


@pytest.mark.parametrize("pha", ["ALLOCATED", "DEMAND_REVIEW"])
def test_chua_cong_bo_thi_chi_admin_xem(pg, pha):  # noqa: F811
    pre = _lan(pg) + CHON + (PHA % (pha, TD)) + GAN
    for actor in ("s1", "c1", "h1"):
        assert _ma(_gt(pg, actor, pre)) == "chua_cong_bo", actor
    assert _gt(pg, "a1", pre)["ok"]


def test_phieu_chua_chon_lan_xep(pg):  # noqa: F811
    assert _ma(_gt(pg, "a1", _lan(pg))) == "chua_chon_lan_xep"


@pytest.mark.parametrize("actor", ["p1", "o1", "a2", "x1"])
def test_phieu_nguoi_la_khong_xem(pg, actor):  # noqa: F811
    assert _ma(_gt(pg, actor, _cong_bo(pg))) in ("khong_du_quyen", "khong_tim_thay")


def test_phieu_anon_va_hoc_ky_khong_ton_tai(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", "select public.phieu_giai_trinh('%s');" % TD)
    assert rc != 0
    rc, out, err = _as(pg, "a1", "", "select public.phieu_giai_trinh(gen_random_uuid())::text;")
    assert rc == 0, err
    assert _ma(json.loads(out.splitlines()[-1])) == "khong_tim_thay"


def test_giao_vien_clb_khong_thay_buoi_cua_clb_khac(pg):  # noqa: F811
    # s1 có thêm một buổi xếp vào FD (CLB c1 không phụ trách): c1 không được thấy hàng đó (club_id, tên, hạng).
    them = ("insert into public.session_day (id, term_id, label, weekday) values ('%s', '%s', 'T9', 5); "
            "insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank) "
            "select run_id, term_id, membership_id, '%s', '%s', 2 from public.allocation_result where club_id = '%s'; "
            % ("00000000-0000-0000-0000-00000000bb09", TD, "00000000-0000-0000-0000-00000000bb09", G["FD"], G["LD"]))
    pre = _cong_bo(pg) + them
    kq = _gt(pg, "c1", pre)
    assert kq["ok"] and len(kq["data"]["phieu"]) == 1
    assert [d["club_id"] for d in kq["data"]["phieu"][0]["dong"]] == [G["LD"]]
    assert "FD" not in json.dumps(kq) and G["FD"] not in json.dumps(kq)
    assert len(_gt(pg, "a1", pre)["data"]["phieu"][0]["dong"]) >= 1


def test_hat_giong_khop_term_lottery(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _cong_bo(pg), "select (public.bien_ban_boc_tham('%s') -> 'data' -> 'run' ->> 'seed')::int = (select seed from public.term_lottery where term_id = '%s');" % (TD, TD))
    assert rc == 0, err
    assert out.splitlines()[-1] == "t"
