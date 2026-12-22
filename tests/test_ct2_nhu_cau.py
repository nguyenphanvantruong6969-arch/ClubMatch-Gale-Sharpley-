# -*- coding: utf-8 -*-
"""CT2: hàm `nhu_cau_clb` (số đếm theo CLB cho giai đoạn Xem nhu cầu) và quyền TĂNG chỗ của quản trị / phụ trách CLB.

Fixture W2 + W3: học kỳ TD (O1) đang DEMAND_REVIEW, buổi dD, CLB LD (c1 phụ trách, 5 chỗ) và FD (Tự do). TO đang OPEN.
"""
import json

import pytest

from test_w2_rls import U, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

MS = "(select id from public.membership where user_id = '%s' and role = 'student')"
# s1: LD rồi FD; s2: hạng 2 là LD, hạng 3 là FD (hạng 1 trống nên LD vẫn đứng đầu); s4: bản nháp, không được đếm.
PHIEU = "".join(
    "insert into public.registration (id, term_id, membership_id, status) values ('%s', '%s', %s, '%s');" % (rid, G["TD"], MS % U[hs], tt)
    + "".join("insert into public.preference (registration_id, term_id, day_id, club_id, rank) values ('%s', '%s', '%s', '%s', %d);"
              % (rid, G["TD"], G["dD"], G[c], r) for c, r in nv)
    for rid, hs, tt, nv in (
        ("00000000-0000-0000-0000-00000000e001", "s1", "submitted", (("LD", 1), ("FD", 2))),
        ("00000000-0000-0000-0000-00000000e002", "s2", "submitted", (("LD", 2), ("FD", 3))),
        ("00000000-0000-0000-0000-00000000e004", "s4", "draft", (("LD", 1),))))


def _goi(pg, actor, term="TD"):  # noqa: F811
    vai = ("set local role anonymous;" if actor == "anon" else
           "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;" % U[actor])
    rc, out, err = pg.psql("begin; set local session_replication_role = replica; %s set local session_replication_role = origin; %s "
                           "select public.nhu_cau_clb('%s')::text; rollback;" % (PHIEU, vai, G[term]))
    return json.loads(out) if rc == 0 else err


def _dem(kq):
    assert kq["ok"], kq
    return {next(k for k, v in G.items() if v == d["club_id"]): (d["nv1"], d["chon"]) for d in kq["data"]}


def test_quan_tri_thay_moi_clb_va_chi_dem_phieu_da_nop(pg):  # noqa: F811
    assert _dem(_goi(pg, "a1")) == {"LD": (2, 2), "FD": (0, 2)}


def test_phu_trach_chi_thay_clb_cua_minh(pg):  # noqa: F811
    assert _dem(_goi(pg, "c1")) == {"LD": (2, 2)}


@pytest.mark.parametrize("actor", ["a2", "s1", "p1", "x1", "o1"])
def test_nguoi_khac_khong_thay(pg, actor):  # noqa: F811
    assert _goi(pg, actor)["errors"][0]["code"] == "khong_tim_thay"


def test_anon_khong_goi_duoc(pg):  # noqa: F811
    assert "permission denied" in _goi(pg, "anon")


@pytest.mark.parametrize("actor", ["a1", "c1"])
def test_cong_con_mo_thi_chua_cho_xem(pg, actor):  # noqa: F811
    assert _goi(pg, actor, "TO")["errors"][0]["code"] == "chua_dong_cong"


@pytest.mark.parametrize("actor,cho,duoc", [("a1", 6, True), ("c1", 6, True), ("c1", 4, False), ("a1", 4, False), ("s1", 6, False), ("a2", 6, False)])
def test_chi_tang_cho(pg, actor, cho, duoc):  # noqa: F811
    """Đúng câu lệnh PATCH mà trang gửi (có điều kiện `capacity < số mới`)."""
    assert pg.changes(actor, "update public.club set capacity = %d where id = '%s' and capacity < %d" % (cho, G["LD"], cho)) is duoc


def test_giai_doan_khac_khong_tang_duoc(pg):  # noqa: F811
    assert not pg.changes("a1", "update public.club set capacity = 9 where id = '%s' and capacity < 9" % G["LC"])
