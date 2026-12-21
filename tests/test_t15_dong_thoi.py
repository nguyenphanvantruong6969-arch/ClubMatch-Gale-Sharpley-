# -*- coding: utf-8 -*-
"""T1-5 L4: công bố doi_clb chạy cùng lúc với tra_loi_loi_moi (hai kết nối Postgres thật).

Dữ liệu được COMMIT vào CSDL tạm của riêng module này (fixture `pg` theo module). q3 (đang ở FD) giữ lời mời C6 mở ở CF và đã xin đổi
sang CE (lần xếp doi_clb đã ghi). Hai thứ tự: công bố trước rồi nhận lời mời, hoặc ngược lại. Bất biến: không bế tắc, không vượt sức
chứa, em không vừa đổi vừa nhận lời mời. Dữ liệu MÔ PHỎNG.
"""
import json
import threading
import time

from test_t15_doi_clb import (CO_BAN, CONG_BO, G, MS, TD, U, ar, moi, ms, san, xep)  # noqa: F401
from test_w2_rls import pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401

OFFER = "(select id from public.seat_offer where membership_id = %s and club_id = '%s' and trang_thai = 'cho')"


def _san(pg):  # noqa: F811
    from test_t15_doi_clb import vong1
    pre = vong1(*CO_BAN) + moi("q3", "CF") + san(("q3", ["CE"]))[len(vong1(*CO_BAN)):] + xep(("q3", "CE", 1))
    rc, _, err = pg.psql("begin; %s commit;" % pre)
    assert rc == 0, err


def _tx(user, goi, ngu=0):
    return ("begin; set local role authenticated; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $x$; "
            "select (%s)::text; %s commit;" % (U[user], goi, "select pg_sleep(%s);" % ngu if ngu else ""))


def _song_song(pg, a, b, tre=0.7):  # noqa: F811
    ket = {}

    def chay(k, sql, doi):
        time.sleep(doi)
        ket[k] = pg.psql(sql)

    th = [threading.Thread(target=chay, args=("a", a, 0)), threading.Thread(target=chay, args=("b", b, tre))]
    [t.start() for t in th]
    [t.join() for t in th]
    for k in ("a", "b"):
        assert ket[k][0] == 0, ket[k][2]                         # không lỗi, không bế tắc (40P01)
    return [json.loads(ket[k][1].splitlines()[0]) for k in ("a", "b")]


def _don(pg):  # noqa: F811
    rc, _, err = pg.psql(
        "set session_replication_role = replica; delete from public.notification; delete from public.seat_offer; delete from public.placement_change; "
        "delete from public.round2_preference; delete from public.round2_window; delete from public.allocation_result; delete from public.allocation_run; "
        "delete from public.term_lottery; delete from public.audit_log where entity_id = '%s'; delete from public.score; delete from public.challenge where club_id in ('%s', '%s', '%s'); "
        "delete from public.club where id in ('%s', '%s', '%s'); delete from public.membership where student_code like 'T15%%'; "
        "delete from public.profile where full_name like 'u q%%'; delete from auth.users where email like 'q%%@t.test'; "
        "update public.term set phase = 'DEMAND_REVIEW' where id = '%s';"
        % (TD, G["CE"], G["CF"], G["CS"], G["CE"], G["CF"], G["CS"], TD))
    assert rc == 0, err


def _kiem(pg):  # noqa: F811
    rc, out, err = pg.psql(
        "select count(*) from public.club c where c.term_id = '%s' and c.capacity is not null and c.type <> 'FREE' and "
        "c.capacity < (select count(*) from app.cho_hien_tai('%s') h where h.club_id = c.id) "
        "+ (select count(*) from public.seat_offer o where o.club_id = c.id and o.trang_thai = 'cho'); "
        "select string_agg(ly_do || ':' || right(club_id::text, 4), ',' order by id) from public.placement_change where membership_id = %s; "
        "select string_agg(trang_thai, ',') from public.seat_offer where membership_id = %s;" % (TD, TD, ms("q3"), ms("q3")))
    assert rc == 0, err
    return out.splitlines()


def test_cong_bo_truoc_nhan_loi_moi_sau(pg):  # noqa: F811
    _don(pg)
    _san(pg)
    nhan = "public.tra_loi_loi_moi(%s, true)" % (OFFER % (ms("q3"), G["CF"]))
    a, b = _song_song(pg, _tx("a1", CONG_BO[7:-7], 2), _tx("q3", nhan))
    assert a["ok"] and not b["ok"] and b["errors"][0]["code"] == "loi_moi_da_dong", (a, b)
    vuot, doi, offer = _kiem(pg)
    assert vuot == "0" and doi == "co_hoi_2:" + G["CE"][-4:] and offer == "huy"


def test_nhan_loi_moi_truoc_cong_bo_sau(pg):  # noqa: F811
    _don(pg)
    _san(pg)
    nhan = "public.tra_loi_loi_moi(%s, true)" % (OFFER % (ms("q3"), G["CF"]))
    a, b = _song_song(pg, _tx("q3", nhan, 2), _tx("a1", CONG_BO[7:-7]))
    assert a["ok"] and not b["ok"] and b["errors"][0]["code"] == "du_lieu_da_doi", (a, b)
    vuot, doi, offer = _kiem(pg)
    assert vuot == "0" and doi == "nhan_loi_moi:" + G["CF"][-4:] and offer == "nhan"
    _don(pg)
