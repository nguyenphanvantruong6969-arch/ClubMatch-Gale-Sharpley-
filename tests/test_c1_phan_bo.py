# -*- coding: utf-8 -*-
"""C1: luu cac lan xep tren web (term_lottery, allocation_run, allocation_result), hat giong khoa, chon lan xep de cong bo.

Fixture W2 + W3: hoc ky TD (O1) dang DEMAND_REVIEW, buoi dD, CLB LD (Gioi han) va FD (Tu do). TO dang OPEN (chua duoc xep).
Ham ghi chi danh cho service_role (route TypeScript, sau khi dong co Python chay). Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_w2_rls import ORG1, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

HASH = "a" * 64
MS = "(select id from public.membership where user_id = '%s' and role = 'student')"
BAT_CHI_DOC = "update public.app_setting set read_only = true, read_only_reason = 'bao tri' where id;"


def _dong(hs, day="dD", club="LD", rank=1, **kw):
    """Bieu thuc SQL jsonb cho mot dong ket qua."""
    club_sql = "null" if club is None else "'%s'" % G[club]
    return ("jsonb_build_object('membership_id', %s, 'day_id', '%s', 'club_id', %s::uuid, 'rank', %s, 'tier', 'regular', "
            "'round', 1, 'lottery_no', %s, 'reason', %s, 'lines', '[]'::jsonb)"
            % (kw.get("ms", MS % U[hs]), G[day], club_sql, "null" if rank is None else rank, kw.get("lottery", 7),
               "'Học sinh được xếp vào LD – nguyện vọng 1.'"))


def _rows(*dong):
    return "jsonb_build_array(%s)" % ", ".join(dong)


HAT = "public.lay_hat_giong('%s', '%s')"
GHI = "public.ghi_lan_xep('%s', '%s', %s, '%s', '%s', %s)"


def _dv(pg, body, pre=""):  # noqa: F811
    """pre voi quyen chu so huu; body (cac cau select tra 1 dong) voi vai service_role."""
    rc, out, err = pg.psql("begin; %s set local role service_role; %s rollback;" % (pre, body))
    assert rc == 0, err
    return out.splitlines()


def _ghi(pg, user="a1", term="TD", seed=None, rows=None, pre="", sau=""):  # noqa: F811
    """Khoa hat giong roi ghi mot lan xep; tra (ket qua lay_hat_giong, ket qua ghi, cac dong sau)."""
    rows = rows or _rows(_dong("s1"), _dong("s2", club="FD", rank=None))
    seed_sql = "(public.lay_hat_giong('%s', '%s') -> 'data' ->> 'seed')::int" % (G[term], U[user]) if seed is None else str(seed)
    out = _dv(pg, "select %s::text; select %s::text; %s" % (
        HAT % (G[term], U[user]), GHI % (G[term], U[user], seed_sql, HASH, HASH, rows), sau), pre=pre)
    return json.loads(out[0]), json.loads(out[1]), out[2:]


def _ma(kq):
    assert not kq["ok"] and kq["data"] is None, kq
    return kq["errors"][0]["code"]


# ------------------------------------------------------------------ hat giong
def test_hat_giong_sinh_mot_lan_va_khoa(pg):  # noqa: F811
    out = _dv(pg, "select %s::text; select %s::text; select count(*) from public.term_lottery;"
              % (HAT % (G["TD"], U["a1"]), HAT % (G["TD"], U["z1"])))
    a, b = json.loads(out[0]), json.loads(out[1])
    assert a["ok"] and b["ok"] and a["data"]["seed"] == b["data"]["seed"]
    assert 0 <= a["data"]["seed"] < 2 ** 31 and out[2] == "1"


@pytest.mark.parametrize("user,term,ma", [("c1", "TD", "khong_du_quyen"), ("a2", "TD", "khong_du_quyen"),
                                          ("s1", "TD", "khong_du_quyen"), ("a1", "TO", "sai_giai_doan_xep")])
def test_hat_giong_tu_choi(pg, user, term, ma):  # noqa: F811
    out = _dv(pg, "select %s::text; select count(*) from public.term_lottery;" % (HAT % (G[term], U[user])))
    assert _ma(json.loads(out[0])) == ma and out[1] == "0"


@pytest.mark.parametrize("actor", ["anon", "a1", "s1", "z1"])
def test_ham_dich_vu_chi_service_role(pg, actor):  # noqa: F811
    rc, _, _ = pg.as_actor(actor, "select %s;" % (HAT % (G["TD"], U["a1"])))
    assert rc != 0
    rc, _, _ = pg.as_actor(actor, "select %s;" % (GHI % (G["TD"], U["a1"], 1, HASH, HASH, "'[]'::jsonb")))
    assert rc != 0


# ------------------------------------------------------------------ ghi lan xep
def test_ghi_lan_xep_va_thong_ke(pg):  # noqa: F811
    _, kq, sau = _ghi(pg, sau="select count(*) from public.allocation_result; "
                              "select count(*) from public.audit_log where action = 'xep_thu'; "
                              "select chosen_at is null from public.allocation_run;")
    assert kq["ok"], kq
    s = kq["data"]["stats"]
    assert s["so_dong"] == 2 and s["so_hoc_sinh"] == 2 and s["nv1"] == 1 and s["tu_do_thay"] == 1
    assert s["chua_xep"] == 0 and s["ty_le_nv1"] == 50.0
    assert sau == ["2", "1", "t"]


def test_dong_chua_xep_duoc_dem(pg):  # noqa: F811
    _, kq, _ = _ghi(pg, rows=_rows(_dong("s1"), _dong("s2", club=None, rank=None)))
    assert kq["ok"] and kq["data"]["stats"]["chua_xep"] == 1 and kq["data"]["stats"]["da_xep"] == 1


def test_hat_giong_khac_bi_tu_choi(pg):  # noqa: F811
    hat, kq, sau = _ghi(pg, seed="(%s -> 'data' ->> 'seed')::int + 1" % (HAT % (G["TD"], U["a1"])),
                        sau="select count(*) from public.allocation_run;")
    assert _ma(kq) == "hat_giong_da_khoa" and kq["errors"][0]["params"]["cu"] == hat["data"]["seed"]
    assert sau == ["0"]


def test_chua_khoa_hat_giong_thi_khong_ghi(pg):  # noqa: F811
    out = _dv(pg, "select %s::text;" % (GHI % (G["TD"], U["a1"], 5, HASH, HASH, _rows(_dong("s1")))))
    assert _ma(json.loads(out[0])) == "hat_giong_da_khoa"


@pytest.mark.parametrize("rows", [
    _rows(_dong("s1", club="L1")),                                   # CLB cua hoc ky khac
    _rows(_dong("s1", day="d1", club="F1")),                         # buoi cua hoc ky khac
    _rows(_dong("s3")),                                              # hoc sinh truong khac
    _rows(_dong("s1", ms="(select id from public.membership where user_id = '%s' and role = 'school_admin')" % U["a1"])),
    _rows(_dong("s1"), _dong("s1", club="FD", rank=None)),           # trung hoc sinh x buoi
    _rows(_dong("s1", rank=0)),
    "'[]'::jsonb", "'{}'::jsonb", "jsonb_build_array(jsonb_build_object('membership_id', 'x'))",
])
def test_du_lieu_sai_khong_ghi_gi(pg, rows):  # noqa: F811
    _, kq, sau = _ghi(pg, rows=rows, sau="select count(*) from public.allocation_run; select count(*) from public.allocation_result;")
    assert _ma(kq) == "du_lieu_sai" and sau == ["0", "0"]


def test_che_do_chi_doc(pg):  # noqa: F811
    out = _dv(pg, "select %s::text;" % (HAT % (G["TD"], U["a1"])), pre=BAT_CHI_DOC)
    assert _ma(json.loads(out[0])) == "che_do_chi_doc"


def test_gioi_han_20_lan_moi_gio(pg):  # noqa: F811
    pre = ("insert into public.term_lottery (term_id, org_id, seed) values ('%(t)s', '%(o)s', 9); "
           "insert into public.allocation_run (org_id, term_id, seed, input_hash, result_hash) "
           "select '%(o)s', '%(t)s', 9, '%(h)s', '%(h)s' from generate_series(1, 20);" % {"t": G["TD"], "o": ORG1, "h": HASH})
    _, kq, _ = _ghi(pg, seed=9, pre=pre)
    assert _ma(kq) == "qua_nhieu_lan_xep"


# ------------------------------------------------------------------ chon lan xep + doc
def _lan(pg, n=1, pre=""):  # noqa: F811
    """SQL (chay truoc, khong in gi): khoa hat giong roi ghi n lan xep cho TD bang vai service_role."""
    body = "perform public.lay_hat_giong('%s', '%s');" % (G["TD"], U["a1"])
    for i in range(n):
        body += ("perform public.ghi_lan_xep('%s', '%s', (select seed from public.term_lottery where term_id = '%s'), "
                 "'%s', '%s', %s);"
                 % (G["TD"], U["a1"], G["TD"], ("%x" % (i + 1)) * 64, HASH,
                    _rows(_dong("s1"), _dong("s2", club="FD", rank=None))))
    return pre + "set local role service_role; do $x$ begin " + body + " end $x$; reset role; "


MOI = "(select id from public.allocation_run order by created_at desc limit 1)"
CU = "(select id from public.allocation_run order by created_at asc limit 1)"


def test_admin_chon_lan_moi_nhat_mo_khoa_cong_bo(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _lan(pg, 2) + "update public.term set phase = 'ALLOCATED' where id = '%s';" % G["TD"],
                       "select public.chon_lan_xep(%s)::text; select public.chon_lan_xep(%s)::text; "
                       "select public.chuyen_giai_doan('%s', 'PUBLISHED')::text; reset role; "
                       "select count(*) from public.allocation_run where chosen_at is not null; "
                       "select allocation_done_at is not null from public.term where id = '%s';"
                       % (CU, MOI, G["TD"], G["TD"]))
    assert rc == 0, err
    dong = out.splitlines()
    assert _ma(json.loads(dong[0])) == "khong_phai_lan_moi_nhat"
    assert json.loads(dong[1])["ok"] and json.loads(dong[2])["ok"], dong
    assert dong[3:] == ["1", "t"]


@pytest.mark.parametrize("actor", ["c1", "a2", "s1", "p1", "o1"])
def test_nguoi_khac_khong_chon_duoc(pg, actor):  # noqa: F811
    rc, out, err = _as(pg, actor, _lan(pg), "select public.chon_lan_xep(%s)::text;" % MOI)
    assert rc == 0, err
    assert _ma(json.loads(out.splitlines()[0])) == "khong_du_quyen"


def test_da_cong_bo_thi_khong_doi_lan_chon(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _lan(pg) + "update public.term set phase = 'PUBLISHED' where id = '%s';" % G["TD"],
                       "select public.chon_lan_xep(%s)::text;" % MOI)
    assert rc == 0, err
    assert _ma(json.loads(out.splitlines()[0])) == "sai_giai_doan_xep"


def _doc(pg, actor, pre, sql):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, sql)
    assert rc == 0, err
    return out.splitlines()[-1]


DEM_KQ = "select count(*) || ':' || count(distinct membership_id) from public.allocation_result;"


@pytest.mark.parametrize("actor,thay", [("a1", "2:2"), ("z1", "2:2"), ("a2", "0:0"), ("c1", "0:0"), ("s1", "0:0"),
                                        ("p1", "0:0")])
def test_doc_truoc_cong_bo(pg, actor, thay):  # noqa: F811
    assert _doc(pg, actor, _lan(pg), DEM_KQ) == thay


@pytest.mark.parametrize("actor,thay", [("a1", "2:2"), ("s1", "1:1"), ("s2", "1:1"), ("s3", "0:0"), ("c1", "0:0")])
def test_doc_sau_cong_bo_hoc_sinh_chi_thay_dong_cua_minh(pg, actor, thay):  # noqa: F811
    pre = _lan(pg) + ("update public.allocation_run set chosen_at = now(); "
                      "update public.term set phase = 'PUBLISHED' where id = '%s';" % G["TD"])
    assert _doc(pg, actor, pre, DEM_KQ) == thay
    if actor in ("s1", "s2"):
        assert _doc(pg, actor, pre, "select count(*) from public.allocation_result where membership_id = %s;"
                    % (MS % U["s1" if actor == "s2" else "s2"])) == "0"


def test_cong_bo_nhung_lan_chua_chon_hoc_sinh_khong_thay(pg):  # noqa: F811
    pre = _lan(pg) + "update public.term set phase = 'PUBLISHED' where id = '%s';" % G["TD"]
    assert _doc(pg, "s1", pre, DEM_KQ) == "0:0"


@pytest.mark.parametrize("actor", ["a1", "s1", "z1"])
def test_khong_ai_sua_ket_qua_truc_tiep(pg, actor):  # noqa: F811
    pre = _lan(pg)
    for dml in ("update public.allocation_result set club_id = null",
                "delete from public.allocation_result",
                "update public.allocation_run set chosen_at = now()",
                "update public.term_lottery set seed = 1",
                "insert into public.term_lottery (term_id, org_id, seed) values ('%s', '%s', 1)" % (G["TC"], ORG1)):
        rc, out, _ = _as(pg, actor, pre, "with x as (%s returning 1) select count(*) from x;" % dml)
        assert rc != 0 or out.splitlines()[-1] == "0", dml


@pytest.mark.parametrize("table", ["term_lottery", "allocation_run", "allocation_result"])
def test_anon_khong_doc(pg, table):  # noqa: F811
    rc, out, _ = pg.as_actor("anon", "select count(*) from public.%s;" % table)
    assert rc != 0 or out == "0"


def test_hat_giong_chi_admin_doc(pg):  # noqa: F811
    pre = _lan(pg)
    assert _doc(pg, "a1", pre, "select count(*) from public.term_lottery;") == "1"
    assert _doc(pg, "s1", pre, "select count(*) from public.term_lottery;") == "0"
    assert _doc(pg, "a2", pre, "select count(*) from public.term_lottery;") == "0"


# ------------------------------------------------------------------ du lieu doi sau lan xep -> khong cong bo duoc
DOI_DU_LIEU = {
    "suc_chua": "update public.club set capacity = coalesce(capacity, 0) + 1 where id = '%s';" % G["LD"],
    "ten_clb": "update public.club set name = name || ' 2' where id = '%s';" % G["LD"],
    "hoc_sinh_nghi": "update public.membership set status = 'left' where user_id = '%s' and role = 'student';" % U["s2"],
    "lop": "update public.membership set class_name = '12Z' where user_id = '%s' and role = 'student';" % U["s1"],
}


@pytest.mark.parametrize("doi", sorted(DOI_DU_LIEU))
def test_du_lieu_doi_sau_lan_xep_thi_khong_chon_duoc(pg, doi):  # noqa: F811
    rc, out, err = _as(pg, "a1", _lan(pg) + DOI_DU_LIEU[doi],
                       "select public.chon_lan_xep(%s)::text; reset role; "
                       "select count(*) from public.allocation_run where chosen_at is not null; "
                       "select allocation_done_at is null from public.term where id = '%s';" % (MOI, G["TD"]))
    assert rc == 0, err
    dong = out.splitlines()
    assert _ma(json.loads(dong[0])) == "du_lieu_da_doi"
    assert dong[1:] == ["0", "t"]


def test_xep_lai_sau_khi_doi_thi_chon_duoc(pg):  # noqa: F811
    pre = _lan(pg) + DOI_DU_LIEU["suc_chua"] + _lan(pg)
    rc, out, err = _as(pg, "a1", pre, "select public.chon_lan_xep(%s)::text;" % MOI)
    assert rc == 0, err
    assert json.loads(out.splitlines()[0])["ok"]


def test_lan_xep_khong_co_dau_van_tay_thi_khong_chon_duoc(pg):  # noqa: F811
    pre = ("insert into public.term_lottery (term_id, org_id, seed) values ('%(t)s', '%(o)s', 9); "
           "insert into public.allocation_run (org_id, term_id, seed, input_hash, result_hash) "
           "values ('%(o)s', '%(t)s', 9, '%(h)s', '%(h)s');" % {"t": G["TD"], "o": ORG1, "h": HASH})
    rc, out, err = _as(pg, "a1", pre, "select public.chon_lan_xep(%s)::text;" % MOI)
    assert rc == 0, err
    assert _ma(json.loads(out.splitlines()[0])) == "du_lieu_da_doi"


def test_ghi_so_dau_van_tay_luc_doc(pg):  # noqa: F811
    """Dau van tay lay_hat_giong tra truoc khi doc: dung thi ghi duoc; du lieu doi giua chung thi tu choi, khong luu gi."""
    rows = _rows(_dong("s1"), _dong("s2", club="FD", rank=None))
    dvt = "(public.lay_hat_giong('%s', '%s') -> 'data' ->> 'dau_van_tay')" % (G["TD"], U["a1"])
    seed = "(select seed from public.term_lottery where term_id = '%s')" % G["TD"]
    ghi = "public.ghi_lan_xep('%s', '%s', %s, '%s', '%s', %s, %%s)" % (G["TD"], U["a1"], seed, HASH, HASH, rows)
    out = _dv(pg, "select %s ~ '^[0-9a-f]{64}$'; select %s::text; select %s::text; select count(*) from public.allocation_run;"
              % (dvt, ghi % dvt, ghi % ("'%s'" % ("b" * 64)),))
    assert out[0] == "t"
    assert json.loads(out[1])["ok"]
    assert _ma(json.loads(out[2])) == "du_lieu_da_doi"
    assert out[3] == "1"


def test_qua_gioi_han_thi_khong_cap_hat_giong(pg):  # noqa: F811
    """AV1 (15.2.2): chặn trước khi động cơ chạy."""
    pre = ("insert into public.term_lottery (term_id, org_id, seed) values ('%(t)s', '%(o)s', 9); "
           "insert into public.allocation_run (org_id, term_id, seed, input_hash, result_hash) "
           "select '%(o)s', '%(t)s', 9, '%(h)s', '%(h)s' from generate_series(1, 20);" % {"t": G["TD"], "o": ORG1, "h": HASH})
    out = _dv(pg, "select %s::text;" % (HAT % (G["TD"], U["a1"])), pre=pre)
    assert _ma(json.loads(out[0])) == "qua_nhieu_lan_xep"
