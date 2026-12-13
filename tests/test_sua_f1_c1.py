# -*- coding: utf-8 -*-
"""SUA-F1 (C1): lần xếp mới xoá lần đã chọn (B1), khoá term trước khi kiểm giai đoạn (B2), chế độ chỉ đọc cho chon_lan_xep (I4).

Fixture C1: học kỳ TD (O1) DEMAND_REVIEW. Mỗi lần thử nằm trong BEGIN ... ROLLBACK, trừ B2 (cần hai kết nối thật, tự dọn).
"""
import json
import threading
import time

from test_c1_phan_bo import BAT_CHI_DOC, HASH, MOI, _dong, _lan, _ma, _rows  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD = G["TD"]


def test_B1_lan_xep_moi_xoa_lan_da_chon_va_khong_cong_bo_duoc(pg):  # noqa: F811
    pre = _lan(pg) + "update public.term set phase = 'ALLOCATED' where id = '%s'; " % TD
    body = ("select public.chon_lan_xep(%s)::text; reset role; " % MOI
            + "select allocation_done_at is not null from public.term where id = '%s'; " % TD
            + "update public.allocation_run set created_at = created_at - interval '1 minute'; "
            + _lan(pg)
            + "select count(*) from public.allocation_run where chosen_at is not null; "
            + "select allocation_done_at is null from public.term where id = '%s'; " % TD
            + "select count(*) from public.audit_log where action = 'huy_chon_lan_xep'; "
            + "set local role authenticated; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $x$; " % U["a1"]
            + "select public.chuyen_giai_doan('%s', 'PUBLISHED')::text; reset role; " % TD
            + "select phase from public.term where id = '%s'; " % TD
            + "set local role authenticated; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $x$; " % U["s1"]
            + "select count(*) from public.allocation_result;")
    rc, out, err = _as(pg, "a1", pre, body)
    assert rc == 0, err
    d = out.splitlines()
    assert json.loads(d[0])["ok"] and d[1] == "t"
    assert d[2:5] == ["0", "t", "1"]
    kq = json.loads(d[5])
    assert not kq["ok"] and "chua_co_lan_xep" in json.dumps(kq["errors"])
    assert d[6] == "ALLOCATED" and d[7] == "0"


def test_B1_chon_lai_lan_moi_thi_cong_bo_duoc(pg):  # noqa: F811
    pre = _lan(pg) + "update public.term set phase = 'ALLOCATED' where id = '%s'; " % TD
    body = ("select public.chon_lan_xep(%s)::text; reset role; " % MOI
            + "update public.allocation_run set created_at = created_at - interval '1 minute'; "
            + _lan(pg)
            + "set local role authenticated; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $x$; " % U["a1"]
            + "select public.chon_lan_xep(%s)::text; " % MOI
            + "select public.chuyen_giai_doan('%s', 'PUBLISHED')::text; reset role; " % TD
            + "select phase from public.term where id = '%s'; " % TD)
    rc, out, err = _as(pg, "a1", pre, body)
    assert rc == 0, err
    d = out.splitlines()
    assert json.loads(d[1])["ok"] and json.loads(d[2])["ok"] and d[3] == "PUBLISHED"


def test_I4_chon_lan_xep_che_do_chi_doc(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _lan(pg) + BAT_CHI_DOC, "select public.chon_lan_xep(%s)::text;" % MOI)
    assert rc == 0, err
    assert _ma(json.loads(out.splitlines()[0])) == "che_do_chi_doc"


def test_B2_phase_doc_lai_sau_khi_khoa_term(pg):  # noqa: F811
    """Tx1 khoá term rồi chuyển sang PUBLISHED; ghi_lan_xep (Tx2) chờ khoá, đọc lại phase -> sai_giai_doan_xep."""
    seed = ("insert into public.term_lottery (term_id, org_id, seed) values ('%s', (select org_id from public.term where id = '%s'), 7) "
            "on conflict do nothing;" % (TD, TD))
    rc, _, err = pg.psql(seed)
    assert rc == 0, err
    ket = {}

    def tx1():
        ket["1"] = pg.psql("begin; select 1 from public.term where id = '%s' for update; select pg_sleep(2); "
                           "update public.term set phase = 'PUBLISHED' where id = '%s'; commit;" % (TD, TD))

    def tx2():
        time.sleep(0.7)
        ghi = ("select public.ghi_lan_xep('%s', '%s', 7, '%s', '%s', %s)::text;"
               % (TD, U["a1"], HASH, HASH, _rows(_dong("s1"))))
        ket["2"] = pg.psql("set role service_role; " + ghi)

    th = [threading.Thread(target=tx1), threading.Thread(target=tx2)]
    [t.start() for t in th]
    [t.join() for t in th]
    try:
        assert ket["1"][0] == 0, ket["1"][2]
        assert ket["2"][0] == 0, ket["2"][2]
        assert _ma(json.loads(ket["2"][1])) == "sai_giai_doan_xep"
        rc, out, _ = pg.psql("select count(*) from public.allocation_run where term_id = '%s';" % TD)
        assert out == "0"
    finally:
        pg.psql("update public.term set phase = 'DEMAND_REVIEW' where id = '%s'; "
                "delete from public.term_lottery where term_id = '%s';" % (TD, TD))
