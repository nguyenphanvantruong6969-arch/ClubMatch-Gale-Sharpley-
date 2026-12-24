# -*- coding: utf-8 -*-
"""DR1 (web): liên kết nhóm dự trữ với một CLB (cột `reserve_group.club_id`) và dấu vân tay đầu vào xếp.

Migration *_dr1_nhom_du_tru_clb.sql: chỉ quản trị, chỉ đến hết Xem nhu cầu, không nhận CLB Tự do hay CLB của học kỳ khác,
xoá CLB chỉ gỡ liên kết. `app.dau_van_tay_xep` không đổi khi chưa có nhóm nào liên kết, đổi khi liên kết hoặc thành viên đổi.
Dùng fixture W2/W3 (Postgres tạm); mọi lần ghi nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import glob
import os

import pytest

from test_w2_rls import ROOT, U, _as, pg  # noqa: F401
from test_w3_rls import G, _sub, du_lieu_w3  # noqa: F401

MIG = sorted(glob.glob(os.path.join(ROOT, "web", "neon", "migrations", "*_dr1_nhom_du_tru_clb.sql")))


def _dvt(term="TO"):
    return "select 'dvt=' || app.dau_van_tay_xep('%s');" % G[term]


def _lien_ket(clb="L1", nhom="rg1"):
    return "update public.reserve_group set club_id = '%s' where id = '%s';" % (G[clb], G[nhom])


def _chu(pg, sql):  # noqa: F811
    """Chạy với quyền chủ sở hữu trong giao dịch bị huỷ."""
    return pg.psql("begin; %s rollback;" % sql)


def _gia_tri(out, khoa):
    return [d.split("=", 1)[1] for d in out.splitlines() if d.startswith(khoa + "=")]


def test_admin_lien_ket_va_go_lien_ket(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", "", _lien_ket() + " select 'c=' || club_id from public.reserve_group where id = '%s';" % G["rg1"]
                       + " update public.reserve_group set club_id = null where id = '%s';" % G["rg1"]
                       + " select 'n=' || coalesce(club_id::text, 'null') from public.reserve_group where id = '%s';" % G["rg1"])
    assert rc == 0, err
    assert _gia_tri(out, "c") == [G["L1"]] and _gia_tri(out, "n") == ["null"]


def test_admin_tao_nhom_kem_clb(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", "", "insert into public.reserve_group (term_id, name, club_id) values ('%s', 'moi', '%s') "
                                     "returning 'c=' || club_id;" % (G["TO"], G["S1"]))
    assert rc == 0, err
    assert _gia_tri(out, "c") == [G["S1"]]


@pytest.mark.parametrize("clb", ["F1", "LD", "L3"], ids=["tu_do", "hoc_ky_khac", "truong_khac"])
def test_tu_choi_clb_tu_do_hoc_ky_khac_truong_khac(pg, clb):  # noqa: F811
    rc, _, _ = _as(pg, "a1", "", _lien_ket(clb))
    assert rc != 0
    rc, _, _ = _as(pg, "a1", "", "insert into public.reserve_group (term_id, name, club_id) values ('%s', 'x', '%s');" % (G["TO"], G[clb]))
    assert rc != 0


@pytest.mark.parametrize("vai", ["a2", "s1", "c1", "p1", "o1"])
def test_vai_khac_khong_doi_duoc(pg, vai):  # noqa: F811
    rc, out, _ = _as(pg, vai, "", "with x as (%s returning 1) select 'n=' || count(*) from x;" % _lien_ket().rstrip(";"))
    assert rc != 0 or _gia_tri(out, "n") == ["0"]


def test_qua_giai_doan_xem_nhu_cau_khong_doi_duoc(pg):  # noqa: F811
    mo_khoa = "alter table public.term disable trigger term_guard_update; update public.term set phase = 'ALLOCATED' where id = '%s';" % G["TO"]
    rc, out, err = _as(pg, "a1", mo_khoa, "with x as (%s returning 1) select 'n=' || count(*) from x;" % _lien_ket().rstrip(";"))
    assert rc == 0, err
    assert _gia_tri(out, "n") == ["0"]


def test_xoa_clb_chi_go_lien_ket(pg):  # noqa: F811
    rc, out, err = _chu(pg, _lien_ket() + " delete from public.club where id = '%s';" % G["L1"]
                        + " select 'n=' || coalesce(club_id::text, 'null') from public.reserve_group where id = '%s';" % G["rg1"])
    assert rc == 0, err
    assert _gia_tri(out, "n") == ["null"]


def test_xoa_hoc_ky_co_lien_ket_khong_loi(pg):  # noqa: F811
    rc, _, err = _chu(pg, _lien_ket() + " delete from public.term where id = '%s';" % G["TO"])
    assert rc == 0, err


def test_dau_van_tay_khong_doi_khi_chua_lien_ket(pg):  # noqa: F811
    """Cùng chuỗi băm như hàm cũ (C1): nhóm và thành viên chưa gắn CLB không đi vào dấu vân tay."""
    c1 = open(os.path.join(ROOT, "web", "neon", "migrations", "20261213140000_c1_phan_bo.sql"), encoding="utf-8").read()
    dau = c1.index("create or replace function app.dau_van_tay_xep")
    cu = c1[dau:c1.index("revoke all on function app.dau_van_tay_xep", dau)].replace("app.dau_van_tay_xep", "app.dvt_c1")
    for term in ("TO", "TC", "TD"):
        rc, out, err = _chu(pg, cu + " select 'cu=' || app.dvt_c1('%s'); %s" % (G[term], _dvt(term)))
        assert rc == 0, err
        assert _gia_tri(out, "cu") == _gia_tri(out, "dvt")


def test_dau_van_tay_doi_khi_lien_ket_va_khi_thanh_vien_doi(pg):  # noqa: F811
    them = ("insert into public.reserve_member (group_id, term_id, membership_id) select '%s', '%s', id from public.membership "
            "where user_id = '%s' and role = 'student';" % (G["rg1"], G["TO"], U["s2"]))
    bo = "delete from public.reserve_member where group_id = '%s';" % G["rg1"]
    go = "update public.reserve_group set club_id = null where id = '%s';" % G["rg1"]
    rc, out, err = _chu(pg, " ".join([_dvt(), _lien_ket(), _dvt(), them, _dvt(), _lien_ket("L2"), _dvt(), bo, _dvt(), them, go, _dvt()]))
    assert rc == 0, err
    goc, gan, them_tv, doi_clb, het_tv, go_lk = _gia_tri(out, "dvt")
    assert len({goc, gan, them_tv, doi_clb}) == 4
    assert het_tv == goc and go_lk == goc      # không còn cặp nào: trở lại đúng dấu vân tay cũ


def test_dau_van_tay_khong_phu_thuoc_ten_hay_so_nhom(pg):  # noqa: F811
    """Cùng tập cặp (CLB, học sinh) thì cùng dấu vân tay, chia vào một hay hai nhóm."""
    sv = "(select id from public.membership where user_id = '%s' and role = 'student')" % U["s1"]
    hai = ("insert into public.reserve_group (id, term_id, name, club_id) values ('00000000-0000-0000-0000-0000000d0001', '%s', 'hai', '%s');"
           " insert into public.reserve_member (group_id, term_id, membership_id) values ('00000000-0000-0000-0000-0000000d0001', '%s', %s);"
           % (G["TO"], G["L1"], G["TO"], sv))
    rc, out, err = _chu(pg, _lien_ket() + _dvt() + hai + _dvt())
    assert rc == 0, err
    a, b = _gia_tri(out, "dvt")
    assert a == b


def test_migration_chay_lai_duoc(pg):  # noqa: F811
    assert MIG, "chưa có migration DR1"
    for _ in range(2):
        rc, _, err = pg.psql(open(MIG[0], encoding="utf-8").read(), migration=True)
        assert rc == 0, err


def test_ham_moi_khong_cho_anon_goi(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", _sub("select app.dau_van_tay_xep('%(TO)s');"))
    assert rc != 0
    rc, _, _ = pg.as_actor("a1", _sub("select app.dau_van_tay_xep('%(TO)s');"))
    assert rc != 0
