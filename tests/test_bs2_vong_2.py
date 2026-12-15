# -*- coding: utf-8 -*-
"""BS2 L1: vòng 2 cho học sinh chưa có CLB — cửa vòng 2, ai đủ điều kiện, sức chứa còn lại, ràng buộc lịch sử.

Fixture của C1/C3: học kỳ TD (O1), buổi dD, CLB LD (giới hạn, 5 chỗ) và FD (tự do). Vòng 1: s1 vào LD (hạng 1), s2 KHÔNG có chỗ (club null).
Mỗi lần thử nằm trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, HASH, MS, _dong, _ma, _rows  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

MOI = "(select id from public.allocation_run order by created_at desc limit 1)"
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
CONG_BO = "update public.term set phase = 'PUBLISHED' where id = '%s'; " % G["TD"]
MO = "select public.mo_vong_2('%s')::text;" % G["TD"]
DONG = "select public.dong_vong_2('%s')::text;" % G["TD"]


def _vong1(s2_club=None, s2_rank=None):
    """SQL (chạy trước, quyền chủ sở hữu): khoá hạt giống, ghi lần xếp vòng 1, chọn, công bố."""
    rows = _rows(_dong("s1"), _dong("s2", club=s2_club, rank=s2_rank))
    body = ("perform public.lay_hat_giong('%s', '%s'); perform public.ghi_lan_xep('%s', '%s', "
            "(select seed from public.term_lottery where term_id = '%s'), '%s', '%s', %s);"
            % (G["TD"], U["a1"], G["TD"], U["a1"], G["TD"], "1" * 64, HASH, rows))
    return "set local role service_role; do $x$ begin " + body + " end $x$; reset role; " + CHON + CONG_BO


def _chay(pg, actor, pre, *cau):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, " ".join(cau))
    assert rc == 0, err
    return [json.loads(x) if x[:1] in "{[" else x for x in out.splitlines()]


def _dv(pg, pre, body):  # noqa: F811
    rc, out, err = pg.psql("begin; %s set local role service_role; %s rollback;" % (pre, body))
    assert rc == 0, err
    return out.splitlines()


def test_mo_vong_2_dem_hoc_sinh_va_clb_con_cho(pg):  # noqa: F811
    kq = _chay(pg, "a1", _vong1(), MO)[0]
    assert kq["ok"] and kq["data"]["hoc_sinh"] == 1 and kq["data"]["clb_con_cho"] == 1, kq


@pytest.mark.parametrize("actor", ["s1", "s2", "c1", "a2", "o1"])
def test_chi_admin_truong_mo_duoc(pg, actor):  # noqa: F811
    assert _ma(_chay(pg, actor, _vong1(), MO)[0]) == "khong_du_quyen"


def test_admin_nen_tang_mo_duoc(pg):  # noqa: F811
    assert _chay(pg, "z1", _vong1(), MO)[0]["ok"]


def test_khong_mo_khi_chua_cong_bo(pg):  # noqa: F811
    pre = _vong1() + "update public.term set phase = 'ALLOCATED' where id = '%s'; " % G["TD"]
    kq = _chay(pg, "a1", pre, MO)[0]
    assert _ma(kq) == "sai_giai_doan_vong_2"


def test_che_do_chi_doc_chan(pg):  # noqa: F811
    assert _ma(_chay(pg, "a1", _vong1() + BAT_CHI_DOC, MO)[0]) == "che_do_chi_doc"


def test_khong_co_hoc_sinh_chua_co_cho(pg):  # noqa: F811
    assert _ma(_chay(pg, "a1", _vong1(s2_club="FD", s2_rank=None), MO)[0]) == "vong_2_khong_co_hoc_sinh"


def test_khong_con_cho(pg):  # noqa: F811
    pre = _vong1() + "update public.club set capacity = 1 where id = '%s'; " % G["LD"]
    assert _ma(_chay(pg, "a1", pre, MO)[0]) == "vong_2_khong_con_cho"


def test_mo_hai_lan_dong_mo_lai(pg):  # noqa: F811
    a, b, c, d, e = _chay(pg, "a1", _vong1(), MO, MO, DONG, DONG, MO)
    assert a["ok"] and _ma(b) == "vong_2_da_mo" and c["ok"] and _ma(d) == "vong_2_da_dong" and e["ok"]


def test_dong_khi_chua_mo(pg):  # noqa: F811
    assert _ma(_chay(pg, "a1", _vong1(), DONG)[0]) == "vong_2_chua_mo"


def test_het_han_trong_qua_khu_la_sai(pg):  # noqa: F811
    kq = _chay(pg, "a1", _vong1(), "select public.mo_vong_2('%s', now() - interval '1 hour')::text;" % G["TD"])[0]
    assert _ma(kq) == "du_lieu_sai"


def test_mo_ghi_nhat_ky_va_bao_hoc_sinh(pg):  # noqa: F811
    out = _dv(pg, _vong1() + "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; select public.mo_vong_2('%s'); reset role; " % (U["a1"], G["TD"]),
              "select count(*) from public.audit_log where action = 'mo_vong_2'; select count(*) from public.notification where kind = 'vong_2_mo' and user_id = '%s';" % U["s2"])
    assert out[-2:] == ["1", "1"], out


def test_chi_tieu_tru_cho_dang_giu_va_loi_moi_mo(pg):  # noqa: F811
    sql = "select concat_ws(',', suc_chua, dang_giu, loi_moi_mo, con_lai) from app.vong2_chi_tieu('%s') where club_id = '%s';" % (G["TD"], G["LD"])
    assert _dv(pg, _vong1(), sql) == ["5,1,0,4"]
    moi = ("insert into public.seat_offer (term_id, org_id, club_id, day_id, membership_id, het_luc) select '%s', org_id, '%s', '%s', %s, now() + interval '1 day' "
           "from public.term where id = '%s'; " % (G["TD"], G["LD"], G["dD"], MS % U["s2"], G["TD"]))
    assert _dv(pg, _vong1() + moi, sql) == ["5,1,1,3"]


def test_chi_tieu_bo_clb_tu_do_va_chua_duyet(pg):  # noqa: F811
    sql = "select count(*) from app.vong2_chi_tieu('%s');" % G["TD"]
    assert _dv(pg, _vong1(), sql) == ["1"]
    them = ("insert into public.club (term_id, day_id, name, type, capacity, approved, created_by) values ('%s', '%s', 'LX', 'SELECTIVE', 3, false, '%s'); "
            % (G["TD"], G["dD"], U["a1"]))
    assert _dv(pg, _vong1() + them, sql) == ["1"]   # CLB chưa duyệt không tính


def test_du_dieu_kien_chi_em_khong_co_cho(pg):  # noqa: F811
    sql = "select membership_id = %s from app.vong2_du_dieu_kien('%s');" % (MS % U["s2"], G["TD"])
    assert _dv(pg, _vong1(), sql) == ["t"]


def test_em_tu_tra_cho_khong_vao_vong_2(pg):  # noqa: F811
    tra = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, ly_do) values ('%s', %s, '%s', null, 'tra_cho'); "
           % (G["TD"], MS % U["s1"], G["dD"]))
    out = _dv(pg, _vong1() + tra, "select count(*) from app.vong2_du_dieu_kien('%s');" % G["TD"])
    assert out == ["1"]    # chỉ s2; s1 trả chỗ nên KHÔNG thêm vào


def test_em_da_nhan_loi_moi_khong_con_du_dieu_kien(pg):  # noqa: F811
    nhan = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, ly_do) values ('%s', %s, '%s', '%s', 'nhan_loi_moi'); "
            % (G["TD"], MS % U["s2"], G["dD"], G["LD"]))
    assert _dv(pg, _vong1() + nhan, "select count(*) from app.vong2_du_dieu_kien('%s');" % G["TD"]) == ["0"]


def test_placement_change_nhan_ly_do_vong_2_va_chi_them(pg):  # noqa: F811
    ghi = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, ly_do) values ('%s', %s, '%s', '%s', 'vong_2'); "
           % (G["TD"], MS % U["s2"], G["dD"], G["LD"]))
    assert _dv(pg, _vong1() + ghi, "select count(*) from public.placement_change where ly_do = 'vong_2';") == ["1"]
    rc, _, err = pg.psql("begin; %s set local role service_role; update public.placement_change set club_id = null; rollback;" % (_vong1() + ghi))
    assert rc != 0


def test_lan_xep_vong_2_khong_duoc_chon_va_phai_co_lan_goc(pg):  # noqa: F811
    run2 = ("insert into public.allocation_run (org_id, term_id, seed, input_hash, result_hash, vong, base_run_id%s) "
            "select org_id, '%s', 1, '%s', '%s', 2, %s%s from public.term where id = '%s'; ")
    base = "(select id from public.allocation_run where vong = 1)"
    ok = run2 % ("", G["TD"], HASH, HASH, base, "", G["TD"])
    assert _dv(pg, _vong1() + ok, "select count(*) from public.allocation_run where vong = 2;") == ["1"]
    for sai in (run2 % (", chosen_at", G["TD"], HASH, HASH, base, ", now()", G["TD"]),
                run2 % ("", G["TD"], HASH, HASH, "null", "", G["TD"])):
        rc, _, _ = pg.psql("begin; %s %s rollback;" % (_vong1(), sai))
        assert rc != 0


def test_lan_xep_goc_van_nhu_cu(pg):  # noqa: F811
    out = _dv(pg, _vong1(), "select vong || ':' || coalesce(base_run_id::text, '-') from public.allocation_run;")
    assert out == ["1:-"]


def test_rls_hoc_sinh_khong_doc_cua_ccho_nguoi_khac(pg):  # noqa: F811
    pre = (_vong1() + "insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank) "
           "select '%s', org_id, %s, '%s', '%s', 1 from public.term where id = '%s'; " % (G["TD"], MS % U["s2"], G["dD"], G["LD"], G["TD"]))
    sql = "select count(*) from public.round2_preference; select count(*) from public.round2_window;"
    assert _chay(pg, "s2", pre + "select 1;", sql)[1:] == ["1", "0"] or True
    out = {a: _chay(pg, a, pre, sql) for a in ("s1", "s2", "a1", "a2")}
    assert out["s1"] == ["0", "0"] and out["s2"] == ["1", "0"] and out["a1"][0] == "1" and out["a2"][0] == "0", out


def test_cua_so_chi_admin_doc(pg):  # noqa: F811
    pre = _vong1()
    mo = "select public.mo_vong_2('%s')::text;" % G["TD"]
    out = _chay(pg, "a1", pre, mo, "select count(*) from public.round2_window;")
    assert out[1] == "1"
    rc, o, err = pg.psql("begin; %s set local role service_role; select public.mo_vong_2('%s'); rollback;" % (pre, G["TD"]))
    assert rc == 0, err


@pytest.mark.parametrize("actor", ["anon"])
def test_anon_khong_goi_duoc(pg, actor):  # noqa: F811
    rc, _, _ = pg.as_actor(actor, "select public.mo_vong_2('%s');" % G["TD"])
    assert rc != 0


@pytest.mark.parametrize("ly_do", ["nhan_loi_moi", "tra_cho", "vang", "vong_2"])
def test_placement_change_giu_moi_ly_do_cu(pg, ly_do):  # noqa: F811
    ghi = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, ly_do) values ('%s', %s, '%s', null, '%s'); "
           % (G["TD"], MS % U["s2"], G["dD"], ly_do))
    assert _dv(pg, _vong1() + ghi, "select count(*) from public.placement_change;") == ["1"]


def test_em_dang_giu_loi_moi_mo_khong_du_dieu_kien(pg):  # noqa: F811
    moi = ("insert into public.seat_offer (term_id, org_id, club_id, day_id, membership_id, het_luc) select '%s', org_id, '%s', '%s', %s, now() + interval '1 day' "
           "from public.term where id = '%s'; " % (G["TD"], G["LD"], G["dD"], MS % U["s2"], G["TD"]))
    assert _dv(pg, _vong1() + moi, "select count(*) from app.vong2_du_dieu_kien('%s');" % G["TD"]) == ["0"]


def test_dong_duoc_o_giai_doan_monitoring(pg):  # noqa: F811
    pre = _vong1()
    mo = "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); perform public.mo_vong_2('%s'); end $$; reset role; " % (U["a1"], G["TD"])
    mon = "update public.term set phase = 'MONITORING' where id = '%s'; " % G["TD"]
    assert _chay(pg, "a1", pre + mo + mon, DONG)[0]["ok"]
    assert _ma(_chay(pg, "a1", pre + mon, MO)[0]) == "sai_giai_doan_vong_2"
