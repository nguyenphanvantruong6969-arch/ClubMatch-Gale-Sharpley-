# -*- coding: utf-8 -*-
"""BS4: so sanh giua cac hoc ky (public.so_sanh_hoc_ky). Chi doc; admin truong, platform admin chi khi mo khoa khan (LT4).

Fixture C1: hoc ky TD (truong O1). Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import MOI, _lan, _ma  # noqa: F401
from test_lt4_mo_khoa_khan import DONG, _mo
from test_w2_rls import ORG1, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

CHON = "update public.allocation_run set chosen_at = now() where id = %s; "
CONG_BO = "update public.term set phase = 'PUBLISHED' where id = '%s'; " % G["TD"]
SS = "select public.so_sanh_hoc_ky('%s'%s)::text;"


def _ss(pg, actor, pre, gom_thu=False, org=None):  # noqa: F811
    tham = ", true" if gom_thu else ""
    rc, out, err = _as(pg, actor, pre, SS % (org or ORG1, tham))
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


@pytest.mark.parametrize("actor", ["c1", "a2", "s1", "p1"])
def test_nguoi_ngoai_khong_xem(pg, actor):  # noqa: F811
    assert _ma(_ss(pg, actor, _lan(pg) + CHON % MOI + CONG_BO)) == "khong_du_quyen"


def test_admin_truong_xem_duoc(pg):  # noqa: F811
    kq = _ss(pg, "a1", _lan(pg) + CHON % MOI + CONG_BO)
    assert kq["ok"], kq
    assert [k["term_id"] for k in kq["data"]["ky"]] == [G["TD"]]


def test_platform_admin_chi_xem_khi_mo_khoa_khan(pg):  # noqa: F811
    """LT4: platform admin mac dinh khong doc so lieu cua truong; mo khoa khan cho truong do thi doc duoc."""
    assert _ma(_ss(pg, "z1", DONG + _lan(pg) + CHON % MOI + CONG_BO)) == "khong_du_quyen"
    kq = _ss(pg, "z1", DONG + _lan(pg) + CHON % MOI + CONG_BO + _mo(ORG1))
    assert kq["ok"], kq
    assert [k["term_id"] for k in kq["data"]["ky"]] == [G["TD"]]


def test_so_lieu_ky_da_cong_bo(pg):  # noqa: F811
    kq = _ss(pg, "a1", _lan(pg) + CHON % MOI + CONG_BO)
    k = kq["data"]["ky"][0]
    t = k["tong"]
    assert k["mo_phong"] is False
    assert (t["n"], t["so_em"], t["nv1"], t["top2"], t["tu_do"], t["chua_co"], t["cham_boc_tham"]) == (2, 2, 1, 1, 1, 0, 0)
    assert k["khieu_nai"] == 0
    assert k["phan_hoi"] == {"tra_loi": 0, "diem_tb": None}


def test_ky_chua_cong_bo_bi_loai_mac_dinh(pg):  # noqa: F811
    pre = _lan(pg) + CHON % MOI + "update public.term set phase = 'ALLOCATED' where id = '%s'; " % G["TD"]
    assert _ss(pg, "a1", pre)["data"]["ky"] == []


def test_gom_thu_co_nhan_mo_phong(pg):  # noqa: F811
    pre = _lan(pg) + CHON % MOI + "update public.term set phase = 'ALLOCATED' where id = '%s'; " % G["TD"]
    ky = _ss(pg, "a1", pre, gom_thu=True)["data"]["ky"]
    assert [(k["term_id"], k["mo_phong"]) for k in ky] == [(G["TD"], True)]


def test_ky_khong_co_lan_da_chon_bi_loai(pg):  # noqa: F811
    assert _ss(pg, "a1", _lan(pg) + CONG_BO)["data"]["ky"] == []


def test_phan_hoi_chi_co_diem_khi_du_5_nguoi(pg):  # noqa: F811
    them = ("insert into auth.users (id, email) select ('00000000-0000-4000-8000-0000000000' || lpad(g::text, 2, '0'))::uuid, "
            "'f' || g || '@x.vn' from generate_series(11, 15) g; "
            "insert into public.membership (org_id, user_id, role, status, student_code) "
            "select '%s', id, 'student', 'active', 'F' || right(id::text, 2) from auth.users where email like 'f__@x.vn'; "
            % ORG1)
    cho_4 = them + ("insert into public.result_feedback (term_id, org_id, membership_id, hai_long) "
                    "select '%s', '%s', id, 3 from public.membership where student_code like 'F%%' and student_code <> 'F15'; "
                    % (G["TD"], ORG1))
    ky4 = _ss(pg, "a1", _lan(pg) + CHON % MOI + CONG_BO + cho_4)["data"]["ky"][0]
    assert ky4["phan_hoi"] == {"tra_loi": 4, "diem_tb": None}
    cho_5 = them + ("insert into public.result_feedback (term_id, org_id, membership_id, hai_long) "
                    "select '%s', '%s', id, case when student_code = 'F15' then 1 else 3 end from public.membership "
                    "where student_code like 'F%%'; " % (G["TD"], ORG1))
    ky5 = _ss(pg, "a1", _lan(pg) + CHON % MOI + CONG_BO + cho_5)["data"]["ky"][0]
    assert ky5["phan_hoi"]["tra_loi"] == 5 and float(ky5["phan_hoi"]["diem_tb"]) == 2.6


def test_chi_doc_van_xem_duoc(pg):  # noqa: F811
    pre = _lan(pg) + CHON % MOI + CONG_BO + "update public.app_setting set read_only = true, read_only_reason = 'bao tri' where id;"
    assert _ss(pg, "a1", pre)["ok"]
