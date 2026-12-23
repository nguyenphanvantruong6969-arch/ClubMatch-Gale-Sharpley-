# -*- coding: utf-8 -*-
"""QL1: tình hình CLB của một học kỳ (chỉ đọc). Fixture C1: học kỳ TD, s1 đang giữ chỗ ở LD, s2 ở FD.

Buổi điểm danh được chèn thẳng (quyền chủ sở hữu) để đặt ngày tuỳ ý. Dữ liệu MÔ PHỎNG.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, MOI, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD, LD, FD, DD, TS = G["TD"], G["LD"], G["FD"], G["dD"], G["TS"]
HOM_NAY = "(now() at time zone 'Asia/Ho_Chi_Minh')::date"
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
PHA = "update public.term set phase = '%s' where id = '%s'; "
ORG = "(select org_id from public.term where id = '%s')" % TD


def _san(pg, pha="PUBLISHED", them=""):  # noqa: F811
    return _lan(pg) + CHON + (PHA % (pha, TD)) + them


def _them_hs(n):
    """Thêm n học sinh vào LD của lần xếp đã chọn (chỉ để đếm sĩ số)."""
    return (
        "insert into auth.users (id, email) select ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid, 'm' || i || '@t.test' "
        "from generate_series(1, {n}) i; "
        "insert into public.membership (org_id, user_id, role, status, student_code) select {org}, "
        "('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid, 'student', 'active', 'X' || i from generate_series(1, {n}) i; "
        "insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank) "
        "select {run}, '{td}', m.id, '{dd}', '{ld}', 1 from public.membership m where m.student_code like 'X%%'; "
    ).format(n=n, org=ORG, run=MOI, td=TD, dd=DD, ld=LD)


def _buoi(lui, co_mat=1, vang=0, phep=0, club=LD, bu=0):
    """Một buổi cách đây `lui` ngày: co_mat / vang / phep là số em đầu danh sách LD (theo student_code) nhận trạng thái đó.
    `bu` = bỏ qua bấy nhiêu em đầu."""
    tong = co_mat + vang + phep
    return (
        "insert into public.attendance_session (term_id, club_id, ngay) values ('{td}', '{club}', {hn} - {lui}); "
        "insert into public.attendance_mark (session_id, term_id, club_id, membership_id, trang_thai) "
        "select (select id from public.attendance_session where club_id = '{club}' and ngay = {hn} - {lui}), '{td}', '{club}', x.id, "
        "case when x.rn <= {cm} then 'co_mat' when x.rn <= {cm} + {v} then 'vang' else 'vang_phep' end "
        "from (select m.id, row_number() over (order by m.student_code) as rn from public.membership m "
        "      join app.cho_hien_tai('{td}') h on h.membership_id = m.id where h.club_id = '{club}') x "
        "where x.rn > {bu} and x.rn <= {bu} + {tong}; "
    ).format(td=TD, club=club, hn=HOM_NAY, lui=lui, cm=co_mat + bu, v=vang, bu=bu, tong=tong)


def _cong_bo(lui):
    return ("insert into public.audit_log (org_id, action, entity, entity_id, after, at) values (%s, 'chuyen_giai_doan', 'term', '%s', "
            "'{\"phase\": \"PUBLISHED\"}', now() - interval '%d days'); " % (ORG, TD, lui))


def _lich(tu_lui, den_toi):
    return ("insert into public.term_calendar (term_id, org_id, tu, den) values ('%s', %s, %s - %d, %s + %d); "
            % (TD, ORG, HOM_NAY, tu_lui, HOM_NAY, den_toi))


def _goi(pg, pre, actor="a1", term=TD):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, "select public.tinh_hinh_clb('%s')::text;" % term)
    assert rc == 0, err
    return json.loads(out)


def _clb(pg, pre, cid=LD, actor="a1"):  # noqa: F811
    kq = _goi(pg, pre, actor)
    assert kq["ok"], kq
    return next(c for c in kq["data"]["clb"] if c["id"] == cid)


@pytest.mark.parametrize("actor", ["a1", "z1"])
def test_admin_doc_duoc(pg, actor):  # noqa: F811
    d = _goi(pg, _san(pg) + _buoi(1), actor)["data"]
    assert d["term"]["id"] == TD
    assert {LD, FD} <= {c["id"] for c in d["clb"]}


@pytest.mark.parametrize("actor", ["c1", "a2", "s1", "p1", "o1", "x1", "n1"])
def test_nguoi_khac_bi_tu_choi(pg, actor):  # noqa: F811
    assert _ma(_goi(pg, _san(pg), actor)) == "khong_du_quyen"


def test_anon_khong_goi_duoc(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", "select public.tinh_hinh_clb('%s');" % TD)
    assert rc != 0


def test_hoc_ky_truong_khac_va_khong_co(pg):  # noqa: F811
    assert _ma(_goi(pg, _san(pg), "a2")) == "khong_du_quyen"
    assert _ma(_goi(pg, _san(pg), term="00000000-0000-0000-0000-0000000000ff")) == "khong_du_quyen"


@pytest.mark.parametrize("pha", ["PUBLISHED", "APPEAL", "MONITORING", "ARCHIVED"])
def test_tu_cong_bo_tro_di(pg, pha):  # noqa: F811
    assert _goi(pg, _san(pg, pha))["ok"]


@pytest.mark.parametrize("pha", ["ALLOCATED", "CLOSED"])
def test_truoc_cong_bo(pg, pha):  # noqa: F811
    assert _ma(_goi(pg, _san(pg, pha))) == "sai_giai_doan_cho"


def test_che_do_chi_doc_van_doc_duoc(pg):  # noqa: F811
    assert _goi(pg, _san(pg, them=BAT_CHI_DOC))["ok"]


def test_chua_co_buoi_nao(pg):  # noqa: F811
    c = _clb(pg, _san(pg))
    assert (c["so_em"], c["so_buoi"], c["buoi_cuoi"], c["ti_le"], c["ti_le_3_cuoi"], c["ti_le_3_truoc"]) == (1, 0, None, None, None, None)
    assert (c["co_mat"], c["vang"], c["vang_phep"], c["so_em_hay_vang"]) == (0, 0, 0, 0)
    assert c["co"] == [] and c["so_ngay"] is None  # không có ngày công bố trong nhật ký: không đoán
    assert c["buoi"]  # nhãn buổi


def test_so_lieu_va_ti_le(pg):  # noqa: F811
    pre = _san(pg) + _them_hs(3) + _buoi(2, co_mat=2, vang=1, phep=1) + _buoi(9, co_mat=4)
    c = _clb(pg, pre)
    assert (c["so_em"], c["so_buoi"], c["co_mat"], c["vang"], c["vang_phep"]) == (4, 2, 6, 1, 1)
    assert c["ti_le"] == 0.75 and c["ti_le_3_cuoi"] is None and c["ti_le_3_truoc"] is None
    hn = _as(pg, "a1", "", "select (%s - 2)::text;" % HOM_NAY)[1]
    assert c["buoi_cuoi"] == hn


@pytest.mark.parametrize("lui,co", [(13, False), (14, True)])
def test_lau_chua_diem_danh_theo_buoi_cuoi(pg, lui, co):  # noqa: F811
    c = _clb(pg, _san(pg) + _buoi(lui))
    assert ("lau_chua_diem_danh" in c["co"]) is co
    assert c["so_ngay"] == lui  # số hiện trong câu lý do


@pytest.mark.parametrize("lui,co", [(13, False), (14, True)])
def test_lau_chua_diem_danh_theo_ngay_cong_bo(pg, lui, co):  # noqa: F811
    assert ("lau_chua_diem_danh" in _clb(pg, _san(pg) + _cong_bo(lui))["co"]) is co


def test_tinh_tu_lan_cong_bo_dau_tien(pg):  # noqa: F811
    assert "lau_chua_diem_danh" in _clb(pg, _san(pg) + _cong_bo(20) + _cong_bo(1))["co"]


def test_khong_co_lau_khi_clb_khong_co_hoc_sinh(pg):  # noqa: F811
    bo_s2 = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do) "
             "select '%s', m.id, '%s', null, null, 'tra_cho' from public.membership m where m.user_id = '%s' and m.role = 'student'; "
             % (TD, DD, U["s2"]))
    c = _clb(pg, _san(pg) + bo_s2 + _cong_bo(40), FD)
    assert c["so_em"] == 0 and c["co"] == []


def test_khong_co_lau_khi_da_luu_tru(pg):  # noqa: F811
    assert _clb(pg, _san(pg, "ARCHIVED") + _cong_bo(40))["co"] == []


@pytest.mark.parametrize("tu_lui,den_toi,co", [
    (40, 10, True),    # hôm nay trong lịch
    (40, -1, False),   # lịch đã hết
    (-1, 40, False),   # lịch chưa bắt đầu
    (13, 40, False),   # lịch mới bắt đầu 13 ngày: đếm từ ngày bắt đầu
    (14, 40, True),
])
def test_lau_chua_diem_danh_theo_lich(pg, tu_lui, den_toi, co):  # noqa: F811
    pre = _san(pg) + _cong_bo(60) + _lich(tu_lui, den_toi)
    assert ("lau_chua_diem_danh" in _clb(pg, pre)["co"]) is co


def test_co_lich_nhung_khong_co_ngay_cong_bo_thi_khong_doan(pg):  # noqa: F811
    assert _clb(pg, _san(pg) + _lich(40, 10))["co"] == []


def test_hoc_ky_khong_co_clb(pg):  # noqa: F811
    assert _goi(pg, _san(pg) + "delete from public.club where term_id = '%s'; " % TD)["data"]["clb"] == []


def _xu_huong(cuoi_co_mat, truoc_co_mat):
    """20 em, 6 buổi: 3 buổi trước mỗi buổi `truoc_co_mat`/20, 3 buổi cuối `cuoi_co_mat`/20."""
    pre = _them_hs(19)
    for i, lui in enumerate((1, 2, 3, 4, 5, 6)):
        cm = cuoi_co_mat if i < 3 else truoc_co_mat
        pre += _buoi(lui, co_mat=cm, vang=20 - cm)
    return pre


@pytest.mark.parametrize("cuoi,truoc,co", [(17, 20, True), (18, 20, False), (20, 17, False)])
def test_co_giam(pg, cuoi, truoc, co):  # noqa: F811
    c = _clb(pg, _san(pg) + _xu_huong(cuoi, truoc))
    assert c["ti_le_3_cuoi"] == cuoi / 20 and c["ti_le_3_truoc"] == truoc / 20
    assert ("giam" in c["co"]) is co


def test_can_du_6_buoi_moi_co_xu_huong(pg):  # noqa: F811
    pre = _san(pg) + _buoi(1, co_mat=0, vang=1) + "".join(_buoi(i) for i in (2, 3, 4, 5))
    c = _clb(pg, pre)
    assert c["so_buoi"] == 5 and c["ti_le_3_cuoi"] is None and "giam" not in c["co"]


@pytest.mark.parametrize("them,vang,co", [
    (13, 3, True),    # 14 em, 3 em = 21%
    (14, 3, True),    # 15 em, 3 em = 20%
    (15, 3, False),   # 16 em, 3 em = 18,75%
    (2, 2, False),    # 3 em, 2 em: chưa đủ 3 em
    (2, 3, True),     # 3 em, 3 em
])
def test_nhieu_hoc_sinh_vang(pg, them, vang, co):  # noqa: F811
    pre = _san(pg) + _them_hs(them) + _buoi(1, co_mat=0, vang=vang) + _buoi(2, co_mat=0, vang=vang)
    c = _clb(pg, pre)
    assert c["so_em_hay_vang"] == vang
    assert ("nhieu_hoc_sinh_vang" in c["co"]) is co


def test_clb_can_xem_len_truoc_roi_theo_ten(pg):  # noqa: F811
    kq = _goi(pg, _san(pg) + _buoi(30))["data"]["clb"]
    assert kq[0]["id"] == LD and kq[0]["co"]
    ten = [c["name"] for c in kq if not c["co"]]
    assert ten == sorted(ten)


def test_khong_ghi_gi(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _san(pg), "select count(*) from public.audit_log; "
                       "select public.tinh_hinh_clb('%s') is not null; select count(*) from public.audit_log;" % TD)
    assert rc == 0, err
    dong = out.splitlines()
    assert dong[0] == dong[2]
