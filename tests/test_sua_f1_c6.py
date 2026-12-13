# -*- coding: utf-8 -*-
"""SUA-F1 (C6/D6): khoá membership trước (B3/B4), sức chứa khi nhận (B5), thứ tự danh sách chờ (B6), chỉ-thêm (S8), I9.

Fixture C1/C6: học kỳ TD (O1), lần xếp đã chọn; LD (LIMITED) có s1, s2 đứng số 1 danh sách chờ LD và đang ở FD.
Thử đồng thời dùng hai kết nối psql thật (commit thật, mô-đun này có CSDL riêng) và tự dọn bằng session_replication_role = replica.
"""
import json
import threading
import time
import uuid

import pytest

from test_c1_phan_bo import MOI, MS, _lan, _ma  # noqa: F401
from test_c6_danh_sach_cho import CHO_S2, CHON, LD1, LOI_MOI, PHA, TRANG, _cho_cua, _chay, _j, _san, _tra_cho  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD, LD, FD, DD = G["TD"], G["LD"], G["FD"], G["dD"]
S = lambda hs: MS % U[hs]  # noqa: E731


def _dang_nhap(hs):
    return "perform set_config('request.jwt.claim.sub', '%s', true);" % U[hs]


def _lam(hs, sql):
    """Thực hiện `sql` (câu perform...) như học sinh hs, chạy trước (quyền chủ sở hữu)."""
    return "do $x$ begin %s %s end $x$; " % (_dang_nhap(hs), sql)


def _tra(hs):
    return _lam(hs, "perform public.tra_cho('%s', '%s');" % (TD, DD))


# ------------------------------------------------------------------ B5
def test_B5_ha_suc_chua_huy_loi_moi_vuot_va_bao_em(pg):  # noqa: F811
    s4 = ("insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines) "
          "select run_id, term_id, %s, day_id, '%s', 1, 'regular', 1, 9, '', '[]'::jsonb from public.allocation_result "
          "where membership_id = %s; " % (S("s4"), LD, S("s1")))
    pre = (_san(pg) + "update public.club set capacity = 2 where id = '%s'; " % LD + s4 + _tra("s1")
           + "update public.club set capacity = 1 where id = '%s'; " % LD)
    out = _chay(pg, "s2", pre, "select public.tra_loi_loi_moi(%s, true)::text; reset role; " % LOI_MOI + TRANG + _cho_cua("s2")
                + "select count(*) from public.notification where kind = 'loi_moi_huy' and user_id = '%s'; " % U["s2"]
                + "select count(*) from public.audit_log where action = 'loi_moi_huy'; ")
    kq = _j(out[0])
    assert _ma(kq) == "loi_moi_da_dong" and kq["errors"][0]["params"]["trang_thai"] == "huy"
    assert out[1:] == ["huy", FD, "1", "1"]


def test_B5_nhan_kiem_lai_suc_chua_ke_ca_khi_trigger_bi_tat(pg):  # noqa: F811
    pre = (_san(pg) + _tra("s1") + "alter table public.club disable trigger club_huy_loi_moi; "
           "update public.allocation_result set club_id = club_id; "
           "insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines) "
           "select run_id, term_id, %s, day_id, '%s', 1, 'regular', 1, 9, '', '[]'::jsonb from public.allocation_result where membership_id = %s; "
           % (S("s4"), LD, S("s2")))
    out = _chay(pg, "s2", pre, "select public.tra_loi_loi_moi(%s, true)::text; reset role; " % LOI_MOI + TRANG + _cho_cua("s2"))
    kq = _j(out[0])
    assert _ma(kq) == "loi_moi_da_dong" and out[1:] == ["huy", FD]


def test_B5_con_cho_thi_nhan_binh_thuong(pg):  # noqa: F811
    out = _chay(pg, "s2", _san(pg) + _tra("s1"), "select public.tra_loi_loi_moi(%s, true)::text; reset role; " % LOI_MOI
                + TRANG + _cho_cua("s2"))
    assert _j(out[0])["ok"] and out[1:] == ["nhan", LD]


# ------------------------------------------------------------------ B6
LE = "00000000-0000-0000-0000-00000000e0e6"
# s1 giữ LD, s4 giữ LE, s2 và s5 ở FD. s2 chờ LD (1) và LE (1, hạng 2); s5 chờ LE (2, hạng 1).
B6 = (
    "insert into public.club (id, term_id, day_id, name, type, capacity, approved, setup_answers, created_by) "
    "values ('%(LE)s', '%(TD)s', '%(DD)s', 'LE', 'LIMITED', 1, true, '{}', '%(a1)s'); "
    "update public.allocation_result set club_id = '%(FD)s', rank = 3, lines = jsonb_build_array("
    "jsonb_build_object('club_id', '%(LD)s', 'rank', 1, 'outcome', 'waitlist', 'waitlist_pos', 1), "
    "jsonb_build_object('club_id', '%(LE)s', 'rank', 2, 'outcome', 'waitlist', 'waitlist_pos', 1), "
    "jsonb_build_object('club_id', '%(FD)s', 'rank', 3, 'outcome', 'placed')) where membership_id = %(s2)s; "
    "insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines) "
    "select run_id, term_id, %(s4)s, day_id, '%(LE)s', 1, 'regular', 1, 9, '', '[]'::jsonb from public.allocation_result where membership_id = %(s2)s; "
    "insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines) "
    "select run_id, term_id, %(s5)s, day_id, '%(FD)s', 2, 'regular', 1, 9, '', jsonb_build_array("
    "jsonb_build_object('club_id', '%(LE)s', 'rank', 1, 'outcome', 'waitlist', 'waitlist_pos', 2), "
    "jsonb_build_object('club_id', '%(FD)s', 'rank', 2, 'outcome', 'placed')) from public.allocation_result where membership_id = %(s2)s; "
) % dict(LE=LE, TD=TD, DD=DD, LD=LD, FD=FD, a1=U["a1"], s2=S("s2"), s4=S("s4"), s5=S("s5"))


def _offer(hs, club):
    return ("select coalesce((select trang_thai from public.seat_offer where membership_id = %s and club_id = '%s'), '-'); "
            % (S(hs), club))


def _b6(pg):  # noqa: F811
    return _lan(pg) + CHON + B6 + LD1 + (PHA % ("PUBLISHED", TD))


def test_B6_em_dung_truoc_dang_vuong_loi_moi_thi_giu_cho_khong_nhay_coc_roi_duoc_moi_khi_tu_choi(pg):  # noqa: F811
    pre = _b6(pg) + _tra("s1") + _tra("s4")          # s2 nhận lời mời LD; chỗ LE trống nhưng s2 (vị trí 1) đang vướng
    out = _chay(pg, "s2", pre, _offer("s2", LD) + _offer("s5", LE) + _offer("s2", LE)
                + "select public.tra_loi_loi_moi(%s, false)::text; reset role; " % LOI_MOI + _offer("s2", LE) + _offer("s5", LE))
    assert out[:3] == ["cho", "-", "-"], out
    assert _j(out[3])["ok"] and out[4:] == ["cho", "-"]


def test_B6_em_dung_truoc_nhan_cho_tot_hon_thi_nguoi_ke_tiep_duoc_moi(pg):  # noqa: F811
    pre = _b6(pg) + _tra("s1") + _tra("s4")
    out = _chay(pg, "s2", pre, "select public.tra_loi_loi_moi(%s, true)::text; reset role; " % LOI_MOI + _offer("s2", LE) + _offer("s5", LE))
    assert _j(out[0])["ok"] and out[1:] == ["-", "cho"]


def test_B6_het_han_cung_moi_lai_theo_thu_tu(pg):  # noqa: F811
    pre = (_b6(pg) + _tra("s1") + _tra("s4") + "set local session_replication_role = replica; "
           "update public.seat_offer set het_luc = now() - interval '1 second' where club_id = '%s'; "
           "set local session_replication_role = origin; " % LD)
    out = _chay(pg, "a1", pre, "reset role; set local role service_role; select public.quet_loi_moi()::text; reset role; "
                + _offer("s2", LD) + _offer("s2", LE) + _offer("s5", LE))
    assert out[1:] == ["het_han", "cho", "-"]


# ------------------------------------------------------------------ S8
@pytest.mark.parametrize("dml", [
    "update public.placement_change set club_id = null",
    "update public.placement_change set ly_do = 'vang'",
    "delete from public.placement_change",
    "update public.seat_offer set het_luc = now() + interval '9 days'",
    "update public.seat_offer set membership_id = (select id from public.membership where role = 'school_admin' limit 1)",
    "update public.seat_offer set waitlist_pos = 99",
    "delete from public.seat_offer",
])
@pytest.mark.parametrize("vai", ["service_role", "owner"])
def test_S8_chi_them_va_chi_doi_trang_thai(pg, dml, vai):  # noqa: F811
    pre = _san(pg) + _tra("s1")
    rc, out, err = pg.psql("begin; %s %s %s; rollback;" % (pre, "set local role service_role;" if vai == "service_role" else "", dml))
    assert rc != 0 and any(k in err for k in ("chi them", "chi doi", "khong xoa")), (rc, err)


def test_S8_service_role_van_doi_duoc_trang_thai_nhung_khong_mo_lai_loi_moi_da_dong(pg):  # noqa: F811
    pre = _san(pg) + _tra("s1")
    rc, out, err = pg.psql("begin; %s set local role service_role; update public.seat_offer set trang_thai = 'huy', tra_loi_luc = now(); "
                           "select count(*) from public.seat_offer where trang_thai = 'huy'; rollback;" % pre)
    assert rc == 0 and out == "1", err
    rc, _, err = pg.psql("begin; %s update public.seat_offer set trang_thai = 'huy', tra_loi_luc = now(); "
                         "update public.seat_offer set trang_thai = 'cho'; rollback;" % pre)
    assert rc != 0 and "da dong" in err


def test_I9_xoa_clb_con_dau_vet_doi_cho_bi_tu_choi_nhung_xoa_hoc_ky_day_chuyen_van_duoc(pg):  # noqa: F811
    pre = _san(pg) + _tra("s1") + _lam("s2", "perform public.tra_loi_loi_moi((select id from public.seat_offer where club_id = '%s'), true);" % LD)
    rc, _, err = pg.psql("begin; %s delete from public.club where id = '%s'; rollback;" % (pre, LD))
    assert rc != 0 and "placement_change_club_id_fkey" in err
    rc, out, err = pg.psql("begin; %s delete from public.term where id = '%s'; "
                           "select count(*) from public.placement_change; rollback;" % (pre, TD))
    assert rc == 0 and out == "0", err


# ------------------------------------------------------------------ B3 / B4: hai kết nối thật
def _huy_du_lieu(pg):  # noqa: F811
    rc, _, err = pg.psql(
        "set session_replication_role = replica; delete from public.seat_offer; delete from public.placement_change; "
        "delete from public.allocation_result; delete from public.allocation_run; delete from public.term_lottery; "
        "delete from public.notification; delete from public.attendance_mark; delete from public.attendance_session; "
        "delete from public.club where id = '%s'; "
        "update public.club set capacity = 5 where id = '%s'; update public.term set phase = 'DEMAND_REVIEW' where id = '%s';" % (LE, LD, TD))
    assert rc == 0, err


def _song_song(pg, a, b, tre=0.7):  # noqa: F811
    ket = {}

    def chay(k, sql, doi):
        time.sleep(doi)
        ket[k] = pg.psql(sql)

    th = [threading.Thread(target=chay, args=("a", a, 0)), threading.Thread(target=chay, args=("b", b, tre))]
    [t.start() for t in th]
    [t.join() for t in th]
    for k in ("a", "b"):
        assert ket[k][0] == 0, ket[k][2]
    return ket


def _tx(hs, goi, ngu=0):
    ngu_sql = "select pg_sleep(%s);" % ngu if ngu else ""
    return ("begin; set local role authenticated; do $x$ begin %s end $x$; select (%s)::text; %s commit;"
            % (_dang_nhap(hs), goi, ngu_sql))


def _cam(pg, pre):  # noqa: F811
    rc, _, err = pg.psql("begin; %s commit;" % pre)
    assert rc == 0, err


def test_B3_tra_cho_hai_lan_cung_luc_lan_hai_thay_da_tra(pg):  # noqa: F811
    _huy_du_lieu(pg)
    _cam(pg, _san(pg))
    goi = "public.tra_cho('%s', '%s')" % (TD, DD)
    ket = _song_song(pg, _tx("s1", goi, 2), _tx("s1", goi))
    a, b = json.loads(ket["a"][1]), json.loads(ket["b"][1])
    assert a["ok"] and _ma(b) == "khong_co_cho_de_tra"
    rc, out, _ = pg.psql("select count(*) from public.placement_change where ly_do = 'tra_cho'; "
                         "select count(*) from public.seat_offer;")
    assert out.splitlines() == ["1", "1"]


def test_B3_tra_cho_va_nhan_loi_moi_cung_luc_khong_tra_nham_clb(pg):  # noqa: F811
    _huy_du_lieu(pg)
    _cam(pg, _san(pg) + _tra("s1"))           # s2 có lời mời LD đang mở và đang ở FD
    nhan = "public.tra_loi_loi_moi((select id from public.seat_offer where club_id = '%s' and trang_thai = 'cho'), true)" % LD
    tra = "public.tra_cho('%s', '%s')" % (TD, DD)
    ket = _song_song(pg, _tx("s2", nhan, 2), _tx("s2", tra))
    assert json.loads(ket["a"][1])["ok"]
    b = json.loads(ket["b"][1])
    assert b["ok"] and b["data"]["club_id"] == LD          # trả đúng chỗ đang giữ (LD), không phải FD đã bỏ
    rc, out, _ = pg.psql("select string_agg(ly_do || ':' || coalesce(club_id::text, '-'), ' ' order by id) "
                         "from public.placement_change where membership_id = %s;" % S("s2"))
    assert out == "nhan_loi_moi:%s tra_cho:-" % LD


def test_B4_tra_cho_do_vang_hai_lan_cung_luc_lan_hai_khong_con_trong_clb(pg):  # noqa: F811
    _huy_du_lieu(pg)
    rc, ms, err = pg.psql("select id from public.membership where user_id = '%s' and role = 'student';" % U["s1"])
    assert rc == 0, err
    s1 = "'%s'::uuid" % ms
    vang = "".join(
        "insert into public.attendance_session (id, term_id, club_id, ngay, created_by) values ('%s', '%s', '%s', current_date - %d, '%s'); "
        "insert into public.attendance_mark (session_id, term_id, club_id, membership_id, trang_thai, set_by) "
        "select id, term_id, club_id, %s, 'vang', '%s' from public.attendance_session where club_id = '%s' and ngay = current_date - %d; "
        % (str(uuid.uuid4()), TD, LD, i, U["c1"], s1, U["c1"], LD, i) for i in (1, 2))
    _cam(pg, _san(pg) + vang)
    goi = "public.tra_cho_do_vang('%s', %s)" % (LD, s1)
    ket = _song_song(pg, _tx("c1", goi, 2), _tx("c1", goi))
    a, b = json.loads(ket["a"][1]), json.loads(ket["b"][1])
    assert a["ok"], a
    assert _ma(b) == "khong_con_trong_clb"
    rc, out, _ = pg.psql("select count(*) from public.placement_change where ly_do = 'vang'; "
                         "select count(*) from public.notification where kind = 'tra_cho_vang';")
    assert out.splitlines() == ["1", "1"]
    _huy_du_lieu(pg)


# ------------------------------------------------------------------ vòng 2 (checker): bế tắc, 23505, S8 không bị lách
def _b6_cam(pg):  # noqa: F811
    """B6 + s4 có thêm dòng chờ LD (để tra_cho của s4 đi LE -> LD); s1, s4 đã trả chỗ nhưng chưa ai được mời."""
    _huy_du_lieu(pg)
    ms = lambda hs: "(select id from public.membership where user_id = '%s' and role = 'student')" % U[hs]  # noqa: E731
    s4 = ("update public.allocation_result set rank = 2, lines = jsonb_build_array("
          "jsonb_build_object('club_id', '%s', 'rank', 1, 'outcome', 'waitlist', 'waitlist_pos', 5), "
          "jsonb_build_object('club_id', '%s', 'rank', 2, 'outcome', 'placed')) where membership_id = %s; " % (LD, LE, ms("s4")))
    _cam(pg, _b6(pg) + s4)


def _tx_giu(sql_giu, ngu, sql_sau):
    return "begin; %s select pg_sleep(%s); %s commit;" % (sql_giu, ngu, sql_sau)


def test_vong2_tra_cho_khoa_clb_theo_thu_tu_id_khong_bi_dat_40P01(pg):  # noqa: F811
    _b6_cam(pg)
    giu = _tx_giu("select 1 from public.club where id = '%s' for update;" % LD, 2, "select 1 from public.club where id = '%s' for update;" % LE)
    ket = _song_song(pg, giu, _tx("s4", "public.tra_cho('%s', '%s')" % (TD, DD)), tre=0.6)
    assert json.loads(ket["b"][1])["ok"]
    _huy_du_lieu(pg)


def test_vong2_nhan_loi_moi_khoa_clb_truoc_seat_offer_khong_deadlock_voi_ha_suc_chua(pg):  # noqa: F811
    _huy_du_lieu(pg)
    s4 = ("insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines) "
          "select run_id, term_id, (select id from public.membership where user_id = '%s' and role = 'student'), day_id, '%s', 1, "
          "'regular', 1, 9, '', '[]'::jsonb from public.allocation_result limit 1; "
          "update public.club set capacity = 2 where id = '%s'; " % (U["s4"], LD, LD))
    _cam(pg, _san(pg) + s4 + _tra("s1"))                       # LD: s4 giữ, s2 có lời mời mở, sức chứa 2
    giu = _tx_giu("select 1 from public.club where id = '%s' for update;" % LD, 2, "update public.club set capacity = 1 where id = '%s';" % LD)
    nhan = "public.tra_loi_loi_moi((select id from public.seat_offer where club_id = '%s' and trang_thai = 'cho'), true)" % LD
    ket = _song_song(pg, giu, _tx("s2", nhan), tre=0.6)
    b = json.loads(ket["b"][1])
    assert _ma(b) == "loi_moi_da_dong" and b["errors"][0]["params"]["trang_thai"] == "huy"
    _huy_du_lieu(pg)


def test_vong2_hai_clb_cung_moi_mot_em_khong_lo_23505(pg):  # noqa: F811
    _huy_du_lieu(pg)
    ms = lambda hs: "(select id from public.membership where user_id = '%s' and role = 'student')" % U[hs]  # noqa: E731
    tra = "".join("insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do) values ('%s', %s, '%s', null, null, 'tra_cho'); "
                  % (TD, ms(h), DD) for h in ("s1", "s4"))
    _cam(pg, _b6(pg) + tra)                                    # LD và LE cùng trống, s2 đứng đầu cả hai, chưa ai được mời
    a = _tx_giu("select app.moi_cho_trong('%s');" % LD, 2, "")
    b = "begin; select app.moi_cho_trong('%s'); commit;" % LE
    _song_song(pg, a, b, tre=0.6)
    rc, out, _ = pg.psql("select string_agg(c.name || ':' || o.trang_thai, ' ' order by c.name) from public.seat_offer o join public.club c on c.id = o.club_id;")
    assert out == "LD:cho"                                     # s2 chỉ có MỘT lời mời; s5 không nhảy cóc vào LE
    _huy_du_lieu(pg)


def test_vong2_khong_ham_nao_xoa_hay_sua_placement_change(pg):  # noqa: F811
    rc, out, err = pg.psql("select coalesce(string_agg(p.proname, ','), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace "
                           "where n.nspname in ('public', 'app') and p.prosrc ~* '(delete[[:space:]]+from|update)[[:space:]]+(public\\.)?placement_change';")
    assert rc == 0 and out == "", out
