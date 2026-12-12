# -*- coding: utf-8 -*-
"""D1: bang cong bang cua mot lan xep (public.cong_bang).

Fixture C1: hoc ky TD (O1), buoi dD, LD (Gioi han), FD (Tu do). Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import CU, HASH, MOI, MS, _lan, _ma, _rows  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

CHON = "update public.allocation_run set chosen_at = now() where id = %s; "
CB = "select public.cong_bang('%s'%s)::text;"


def _cb(pg, actor, pre, run=None):  # noqa: F811
    tham = "" if run is None else ", %s" % run
    rc, out, err = _as(pg, actor, pre, CB % (G["TD"], tham))
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def _dong_bt(hs, club, rank, lines):
    """Dong ket qua co cac dong ly do (lines) tu dat."""
    club_sql = "null" if club is None else "'%s'" % G[club]
    return ("jsonb_build_object('membership_id', %s, 'day_id', '%s', 'club_id', %s::uuid, 'rank', %s, 'tier', 'regular', "
            "'round', 1, 'lottery_no', 3, 'reason', 'x', 'lines', '%s'::jsonb)"
            % (MS % U[hs], G["dD"], club_sql, "null" if rank is None else rank, json.dumps(lines)))


def _lan_bt(rows):
    body = ("perform public.lay_hat_giong('%s', '%s'); perform public.ghi_lan_xep('%s', '%s', "
            "(select seed from public.term_lottery where term_id = '%s'), '%s', '%s', %s);"
            % (G["TD"], U["a1"], G["TD"], U["a1"], G["TD"], "b" * 64, HASH, rows))
    return "set local role service_role; do $x$ begin " + body + " end $x$; reset role; "


@pytest.mark.parametrize("actor", ["c1", "a2", "s1", "p1", "o1"])
def test_nguoi_ngoai_khong_xem(pg, actor):  # noqa: F811
    assert _ma(_cb(pg, actor, _lan(pg) + CHON % MOI)) == "khong_du_quyen"


def test_chua_chon_lan_nao(pg):  # noqa: F811
    assert _ma(_cb(pg, "a1", _lan(pg))) == "chua_chon_lan_xep"


def test_lan_cua_hoc_ky_khac_bi_tu_choi(pg):  # noqa: F811
    kq = _cb(pg, "a1", _lan(pg), run="'%s'" % G["TD"])  # mot uuid khong phai lan xep
    assert _ma(kq) == "chua_chon_lan_xep"


@pytest.mark.parametrize("actor", ["a1", "z1"])
def test_so_lieu_lan_da_chon(pg, actor):  # noqa: F811
    kq = _cb(pg, actor, _lan(pg) + CHON % MOI)
    assert kq["ok"], kq
    d = kq["data"]
    assert d["run"]["chosen"] is True
    t = d["tong"]
    assert (t["n"], t["so_em"], t["nv1"], t["co_nv"], t["tu_do"], t["chua_co"]) == (2, 2, 1, 1, 1, 0)
    assert (t["cham_boc_tham"], t["vao_nho_boc_tham"]) == (0, 0)
    assert d["theo_hang"] == [{"rank": 1, "n": 1}]
    assert [b["n"] for b in d["theo_buoi"]] == [2]


def test_xem_lan_thu_chua_chon(pg):  # noqa: F811
    kq = _cb(pg, "a1", _lan(pg, 2) + CHON % MOI, run=CU)
    assert kq["ok"] and kq["data"]["run"]["chosen"] is False


def test_lop_nho_chi_co_tong(pg):  # noqa: F811
    pre = _lan(pg) + CHON % MOI + "update public.membership set class_name = '10A1' where role = 'student';"
    lop = _cb(pg, "a1", pre)["data"]["theo_lop"]
    assert lop == [{"lop": "10A1", "n": 2, "an": True}]


def test_boc_tham_va_chua_co_cho(pg):  # noqa: F811
    l_bt = [{"club_id": G["LD"], "rank": 1, "outcome": "ACCEPTED", "reason": "LOTTERY"}]
    l_truot = [{"club_id": G["LD"], "rank": 1, "outcome": "REMOVED", "reason": "LOTTERY"}]
    pre = _lan_bt(_rows(_dong_bt("s1", "LD", 1, l_bt), _dong_bt("s2", None, None, l_truot))) + CHON % MOI
    t = _cb(pg, "a1", pre)["data"]["tong"]
    assert (t["n"], t["nv1"], t["chua_co"], t["cham_boc_tham"], t["vao_nho_boc_tham"]) == (2, 1, 1, 2, 1)


THEM_3 = """
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000d1', 'd1@x.vn'),
  ('00000000-0000-4000-8000-0000000000d2', 'd2@x.vn'), ('00000000-0000-4000-8000-0000000000d3', 'd3@x.vn');
insert into public.membership (org_id, user_id, role, status, student_code, class_name)
  select '%s', id, 'student', 'active', 'D' || right(id::text, 2), '10A1' from auth.users where email like 'd_@x.vn';
insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, reason, lines)
  select r.id, r.term_id, m.id, '%s', null, null, 'x', '[]'::jsonb
    from public.allocation_run r, public.membership m
   where r.id = %s and m.student_code like 'D%%';
"""


def test_lop_du_5_luot_co_phan_bo(pg):  # noqa: F811
    from test_w2_rls import ORG1
    pre = (_lan(pg) + CHON % MOI + "update public.membership set class_name = '10A1' where role = 'student' and org_id = '%s';" % ORG1
           + THEM_3 % (ORG1, G["dD"], MOI))
    lop = _cb(pg, "a1", pre)["data"]["theo_lop"]
    assert len(lop) == 1, lop
    x = lop[0]
    assert (x["lop"], x["n"], x["an"], x["nv1"], x["tu_do"], x["chua_co"]) == ("10A1", 5, False, 1, 1, 3)


def test_chi_doc_van_xem_duoc(pg):  # noqa: F811
    pre = _lan(pg) + CHON % MOI + "update public.app_setting set read_only = true, read_only_reason = 'bao tri' where id;"
    assert _cb(pg, "a1", pre)["ok"]
