# -*- coding: utf-8 -*-
"""DR1 (web): liên kết nhóm dự trữ với một CLB (cột `reserve_group.club_id`) và dấu vân tay đầu vào xếp.

Migration *_dr1_nhom_du_tru_clb.sql: chỉ quản trị, chỉ đến hết Xem nhu cầu, không nhận CLB Tự do hay CLB của học kỳ khác,
xoá CLB chỉ gỡ liên kết. `app.dau_van_tay_xep` không đổi khi chưa có nhóm nào liên kết, đổi khi liên kết hoặc thành viên đổi.
Dùng fixture W2/W3 (Postgres tạm); mọi lần ghi nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import glob
import json
import os

import pytest

from test_lt4_mo_khoa_khan import DONG, _mo
from test_w2_rls import ORG1, ROOT, U, _as, pg  # noqa: F401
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


# ------------------------------------------------------------------ chặn sang ALLOCATED khi giữ quá số chỗ
# ALLOCATED khoá nhóm dự trữ và chỉ tiêu, không quay lại được: nếu vượt ở đó thì mọi lần xếp đều dừng.
def _ms(u):
    return "(select id from public.membership where user_id = '%s' and role = 'student')" % U[u]


def _nen(cho=1, lien_ket=True, hs=("s1", "s2"), trang_thai="submitted"):
    """Học kỳ TD (Xem nhu cầu): CLB LD `cho` chỗ, nhóm gắn LD gồm `hs`, mỗi em có phiếu chọn LD."""
    g = "00000000-0000-0000-0000-0000000d0002"
    sql = ["update public.club set capacity = %d where id = '%s';" % (cho, G["LD"]),
           "insert into public.reserve_group (id, term_id, name, club_id) values ('%s', '%s', 'giu', %s);"
           % (g, G["TD"], "'%s'" % G["LD"] if lien_ket else "null")]
    for i, u in enumerate(hs):
        r = "00000000-0000-0000-0000-0000000d01%02d" % i
        sql += ["insert into public.reserve_member (group_id, term_id, membership_id) values ('%s', '%s', %s);" % (g, G["TD"], _ms(u)),
                "insert into public.registration (id, term_id, membership_id, status) values ('%s', '%s', %s, '%s');"
                % (r, G["TD"], _ms(u), trang_thai),
                "insert into public.preference (registration_id, term_id, day_id, club_id, rank) values ('%s', '%s', '%s', '%s', 1);"
                % (r, G["TD"], G["dD"], G["LD"])]
    return " ".join(sql)


def _thu_va_chuyen(pg, pre):  # noqa: F811
    body = ("select 'thu=' || (public.kiem_tra_chuyen('%(t)s', 'ALLOCATED'))::text; "
            "select 'chuyen=' || (public.chuyen_giai_doan('%(t)s', 'ALLOCATED'))::text;") % {"t": G["TD"]}
    rc, out, err = _as(pg, "a1", pre, body)
    assert rc == 0, err
    return json.loads(_gia_tri(out, "thu")[0]), json.loads(_gia_tri(out, "chuyen")[0])


def test_giu_qua_so_cho_thi_khong_sang_allocated(pg):  # noqa: F811
    thu, chuyen = _thu_va_chuyen(pg, _nen(cho=1))
    for kq in (thu, chuyen):
        assert kq["ok"] is False
        assert [(e["code"], e["params"]) for e in kq["errors"]] == [("giu_cho_vuot_cho", {"clb": "LD", "n": 2, "suc_chua": 1})]


@pytest.mark.parametrize("pre", [
    _nen(cho=2),                                   # vừa đủ
    _nen(lien_ket=False),                          # nhóm chưa gắn CLB
    _nen(trang_thai="draft"),                      # phiếu nháp không tính
], ids=["vua_du", "chua_lien_ket", "phieu_nhap"])
def test_khong_vuot_thi_van_chuyen_duoc(pg, pre):  # noqa: F811
    thu, chuyen = _thu_va_chuyen(pg, pre)
    assert thu["ok"] is True and chuyen["ok"] is True, (thu, chuyen)


def test_hoc_sinh_khong_con_hoc_khong_tinh(pg):  # noqa: F811
    nghi = " update public.membership set status = 'left' where id = %s;" % _ms("s2")
    thu, chuyen = _thu_va_chuyen(pg, _nen(cho=1) + nghi)
    assert thu["ok"] is True and chuyen["ok"] is True, (thu, chuyen)


# ------------------------------------------------------------------ LT4: quản trị nền tảng chỉ vào khi mở khoá khẩn
def _z1(pg, pre):  # noqa: F811
    body = ("select 'thu=' || (public.kiem_tra_chuyen('%(t)s', 'ALLOCATED'))::text; "
            "select 'chuyen=' || (public.chuyen_giai_doan('%(t)s', 'ALLOCATED'))::text;") % {"t": G["TD"]}
    rc, out, err = _as(pg, "z1", pre, body)
    assert rc == 0, err
    return json.loads(_gia_tri(out, "thu")[0]), json.loads(_gia_tri(out, "chuyen")[0])


def test_quan_tri_nen_tang_khong_mo_khoa_thi_khong_du_quyen(pg):  # noqa: F811
    for kq in _z1(pg, DONG):
        assert kq["ok"] is False and [e["code"] for e in kq["errors"]] == ["khong_du_quyen"], kq


def test_quan_tri_nen_tang_da_mo_khoa_thi_duoc(pg):  # noqa: F811
    thu, chuyen = _z1(pg, DONG + _mo(ORG1))
    assert thu["ok"] is True and chuyen["ok"] is True, (thu, chuyen)


def _than(duong, ten="public.kiem_tra_chuyen"):
    with open(duong, encoding="utf-8") as f:
        s = f.read()
    i = s.lower().rindex("create or replace function %s(" % ten)
    dau = s.index("$function$", i) + len("$function$")
    return s[dau:s.index("$function$", dau)]


def test_kiem_tra_chuyen_cua_dr1_chi_them_khoi_dr1_vao_ban_moi_nhat():
    """Định nghĩa lại hàm phải lấy bản MỚI NHẤT trước đó (tìm không phân biệt hoa thường), chỉ thêm khối DR1."""
    truoc = [p for p in sorted(glob.glob(os.path.join(ROOT, "web", "neon", "migrations", "*.sql"))) if p < MIG[0]
             and "create or replace function public.kiem_tra_chuyen(" in open(p, encoding="utf-8").read().lower()]
    moi = _than(MIG[0])
    a, b = moi.index("    -- DR1:"), moi.index("    -- het DR1\n") + len("    -- het DR1\n")
    assert moi[:a] + moi[b:] == _than(truoc[-1])
