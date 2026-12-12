# -*- coding: utf-8 -*-
"""W3 L2: ma tran RLS cho web/neon/migrations/*_w3_hoc_ky.sql (term, session_day, club, club_staff, reserve_*,
registration, preference, medal, view club_demand, ham chuyen_giai_doan).

Dung lai ha tang Postgres tam cua tests/test_w2_rls.py (stub Neon + moi migration + fixture W2); them du lieu W3.
Moi lan thu ghi nam trong BEGIN ... ROLLBACK. Khong co Postgres thi skip (nhu W2).

Vai (tu fixture W2): a1 admin O1, a2 admin O2, s1/s2 HS O1, s3 HS O2, p1 phu huynh DA xac minh cua s1, p2 chua xac minh cua s2,
c1 club_staff O1, x1 school_admin dang cho duyet O1, o1 khong thuoc truong nao, z1 platform admin. Them: s4 HS O1 (chua dang ky).
"""
import glob
import os
import re

import pytest
from test_w2_rls import ORG1, ORG2, REV, ROOT, U, _as, _upd, pg  # noqa: F401  (pg: fixture dung chung)

_N = iter(range(1, 1000))


def _id(ten):
    return "00000000-0000-0000-0000-%012x" % (0xA000 + next(_N))


# ------------------------------------------------------------------ id doc duoc
G = {n: _id(n) for n in [
    "TS", "TP", "TO", "TC", "TD", "T2",                                   # hoc ky: SETUP, PRECHECK, OPEN, CLOSED, DEMAND_REVIEW, (O2) OPEN
    "dS", "dP", "d1", "d2", "dC", "dD", "d3",                             # ngay
    "cs", "cp", "F1", "L1", "L2", "S1", "SU", "F2", "LC", "LD", "FD", "L3",   # CLB
    "r1", "r2", "r3", "r4", "rC", "rg1"]}                                   # dang ky, nhom du tru
S4 = "00000000-0000-0000-0000-0000000000a4"
S5 = "00000000-0000-0000-0000-0000000000a5"
U["s4"] = S4
U["s5"] = S5
REV.update({v: k for k, v in G.items()})
REV[S4] = "s4"
REV[S5] = "s5"

FIXTURE = """
insert into auth.users (id, email) values ('%(S4)s', 's4@t.test'), ('%(S5)s', 's5@t.test');
insert into public.profile (user_id, full_name, dob_year) values ('%(S4)s', 'u s4', 2008), ('%(S5)s', 'u s5', 2008);
insert into public.membership (org_id, user_id, role, status, student_code) values ('%(O1)s', '%(S4)s', 'student', 'active', 'S004'), ('%(O1)s', '%(S5)s', 'student', 'active', 'S005');

insert into public.term (id, org_id, name, phase, phase_changed_at) values
  ('%(TS)s', '%(O1)s', 'Setup',   'SETUP',         now()),
  ('%(TP)s', '%(O1)s', 'Precheck','PRECHECK',      now()),
  ('%(TO)s', '%(O1)s', 'Open',    'OPEN',          now() - interval '6 days'),
  ('%(TC)s', '%(O1)s', 'Closed',  'CLOSED',        now()),
  ('%(TD)s', '%(O1)s', 'Demand',  'DEMAND_REVIEW', now() - interval '3 days'),
  ('%(T2)s', '%(O2)s', 'Open2',   'OPEN',          now());
insert into public.session_day (id, term_id, label, weekday) values
  ('%(dS)s', '%(TS)s', 'T2', 1), ('%(dP)s', '%(TP)s', 'T2', 1), ('%(d1)s', '%(TO)s', 'T2', 1), ('%(d2)s', '%(TO)s', 'T3', 2),
  ('%(dC)s', '%(TC)s', 'T2', 1), ('%(dD)s', '%(TD)s', 'T2', 1), ('%(d3)s', '%(T2)s', 'T2', 1);
insert into public.club (id, term_id, day_id, name, type, capacity, room_capacity, max_groups, approved, setup_answers, created_by) values
  ('%(cs)s', '%(TS)s', '%(dS)s', 'cs', 'LIMITED',   5,    null, null, true,  '{}', '%(a1)s'),
  ('%(cp)s', '%(TP)s', '%(dP)s', 'cp', 'SELECTIVE', 2,    null, null, false, '{}', '%(a1)s'),
  ('%(F1)s', '%(TO)s', '%(d1)s', 'F1', 'FREE',      null, 30,   null, true,  '{}', '%(a1)s'),
  ('%(L1)s', '%(TO)s', '%(d1)s', 'L1', 'LIMITED',   3,    null, null, true,  '{}', '%(a1)s'),
  ('%(L2)s', '%(TO)s', '%(d1)s', 'L2', 'LIMITED',   3,    null, null, true,  '{}', '%(a1)s'),
  ('%(S1)s', '%(TO)s', '%(d1)s', 'S1', 'SELECTIVE', 2,    null, null, true,  '{"diem_san":"5","loai_thu_thach":"VIDEO"}', '%(a1)s'),
  ('%(SU)s', '%(TO)s', '%(d1)s', 'SU', 'SELECTIVE', 2,    null, null, false, '{}', '%(a1)s'),
  ('%(F2)s', '%(TO)s', '%(d2)s', 'F2', 'FREE',      null, 30,   null, true,  '{}', '%(a1)s'),
  ('%(LC)s', '%(TC)s', '%(dC)s', 'LC', 'LIMITED',   4,    null, null, true,  '{}', '%(a1)s'),
  ('%(LD)s', '%(TD)s', '%(dD)s', 'LD', 'LIMITED',   5,    null, null, true,  '{}', '%(a1)s'),
  ('%(FD)s', '%(TD)s', '%(dD)s', 'FD', 'FREE',      null, 30,   2,    true,  '{}', '%(a1)s'),
  ('%(L3)s', '%(T2)s', '%(d3)s', 'L3', 'LIMITED',   3,    null, null, true,  '{}', '%(a2)s');
insert into public.club_staff (club_id, user_id) values
  ('%(L1)s', '%(c1)s'), ('%(SU)s', '%(c1)s'), ('%(cs)s', '%(c1)s'), ('%(cp)s', '%(c1)s'), ('%(LD)s', '%(c1)s');

insert into public.registration (id, term_id, membership_id, status) values
  ('%(r1)s', '%(TO)s', (select id from public.membership where user_id = '%(s1)s' and role = 'student'), 'submitted'),
  ('%(r2)s', '%(TO)s', (select id from public.membership where user_id = '%(s2)s' and role = 'student'), 'submitted'),
  ('%(r4)s', '%(TO)s', (select id from public.membership where user_id = '%(S4)s' and role = 'student'), 'draft'),
  ('%(rC)s', '%(TC)s', (select id from public.membership where user_id = '%(s1)s' and role = 'student'), 'submitted'),
  ('%(r3)s', '%(T2)s', (select id from public.membership where user_id = '%(s3)s' and role = 'student'), 'submitted');
insert into public.preference (registration_id, term_id, day_id, club_id, rank) values
  ('%(r1)s', '%(TO)s', '%(d1)s', '%(L1)s', 1), ('%(r1)s', '%(TO)s', '%(d1)s', '%(F1)s', 2),
  ('%(r2)s', '%(TO)s', '%(d1)s', '%(L1)s', 1), ('%(r2)s', '%(TO)s', '%(d1)s', '%(L2)s', 2),
  ('%(rC)s', '%(TC)s', '%(dC)s', '%(LC)s', 1), ('%(r3)s', '%(T2)s', '%(d3)s', '%(L3)s', 1);
insert into public.medal (registration_id, term_id, day_id, club_id, medal) values
  ('%(r1)s', '%(TO)s', '%(d1)s', '%(L1)s', 'GOLD'), ('%(rC)s', '%(TC)s', '%(dC)s', '%(LC)s', 'GOLD');
insert into public.reserve_group (id, term_id, name) values ('%(rg1)s', '%(TO)s', 'Ban dieu hanh');
insert into public.reserve_member (group_id, term_id, membership_id)
  select '%(rg1)s', '%(TO)s', id from public.membership where user_id = '%(s1)s' and role = 'student';
"""


@pytest.fixture(scope="module", autouse=True)
def du_lieu_w3(pg):  # noqa: F811
    d = dict(U)
    d.update(G)
    d.update(O1=ORG1, O2=ORG2, S4=S4, S5=S5)
    rc, _, err = pg.psql(FIXTURE % d)
    assert rc == 0, "fixture W3: " + err
    return d


def _sub(s, **kw):
    d = dict(U)
    d.update(G)
    d.update(O1=ORG1, O2=ORG2)
    d.update(kw)
    return s % d


# ------------------------------------------------------------------ cau truc
W3_TABLES = ["term", "session_day", "club", "club_staff", "reserve_group", "reserve_member", "registration",
             "preference", "medal"]


def test_moi_bang_w3_bat_rls(pg):  # noqa: F811
    rc, out, _ = pg.psql("select string_agg(relname, ' ') from pg_class c join pg_namespace n on n.oid = c.relnamespace "
                         "where n.nspname = 'public' and c.relkind = 'r' and relname in (%s) and not c.relrowsecurity;"
                         % ", ".join("'%s'" % t for t in W3_TABLES))
    assert rc == 0 and out == ""
    rc, out, _ = pg.psql("select count(*) from pg_class where relnamespace = 'public'::regnamespace and relname in (%s);"
                         % ", ".join("'%s'" % t for t in W3_TABLES))
    assert out == str(len(W3_TABLES))


@pytest.mark.parametrize("table", W3_TABLES + ["club_demand"])
def test_anon_khong_doc_khong_ghi_w3(pg, table):  # noqa: F811
    rc, out, _ = pg.as_actor("anon", "select count(*) from public.%s;" % table)
    assert rc != 0 or out == "0"
    if table != "club_demand":
        rc, _, _ = pg.as_actor("anon", "insert into public.%s select * from public.%s limit 0;" % (table, table))
        assert rc != 0


def test_authenticated_khong_goi_duoc_trigger_va_anon_khong_goi_chuyen_giai_doan(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("a1", "select public.audit_w3_change();")
    assert rc != 0
    rc, _, _ = pg.as_actor("anon", _sub("select public.chuyen_giai_doan('%(TS)s', 'PRECHECK');"))
    assert rc != 0


def test_club_demand_chi_co_so_dem(pg):  # noqa: F811
    rc, out, _ = pg.psql("select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns "
                         "where table_schema = 'public' and table_name = 'club_demand';")
    assert out == "club_id,chosen,capacity"


# ------------------------------------------------------------------ doc: moi vai x moi bang
ACTORS = ["anon", "a1", "a2", "s1", "s2", "s3", "s4", "p1", "p2", "c1", "x1", "o1", "z1", "n1"]
ALL_TERMS = {"TS", "TP", "TO", "TC", "TD", "T2"}
O1_TERMS = {"TS", "TP", "TO", "TC", "TD"}
FROM_OPEN = {"TO", "TC", "TD"}
O1_CLUBS = {"cs", "cp", "F1", "L1", "L2", "S1", "SU", "F2", "LC", "LD", "FD"}
O1_CLUBS_MEMBER = {"F1", "L1", "L2", "S1", "F2", "LC", "LD", "FD"}      # da duyet + tu OPEN
ALL_CLUBS = O1_CLUBS | {"L3"}

READS = {
    "term": ("id", {"a1": O1_TERMS, "a2": {"T2"}, "c1": O1_TERMS, "z1": ALL_TERMS,
                    "s1": FROM_OPEN, "s2": FROM_OPEN, "s4": FROM_OPEN, "p1": FROM_OPEN, "s3": {"T2"}}),
    "session_day": ("id", {"a1": {"dS", "dP", "d1", "d2", "dC", "dD"}, "a2": {"d3"}, "c1": {"dS", "dP", "d1", "d2", "dC", "dD"},
                           "z1": {"dS", "dP", "d1", "d2", "dC", "dD", "d3"},
                           "s1": {"d1", "d2", "dC", "dD"}, "s2": {"d1", "d2", "dC", "dD"}, "s4": {"d1", "d2", "dC", "dD"},
                           "p1": {"d1", "d2", "dC", "dD"}, "s3": {"d3"}}),
    "club": ("id", {"a1": O1_CLUBS, "a2": {"L3"}, "z1": ALL_CLUBS,
                    "c1": O1_CLUBS_MEMBER | {"SU", "cs", "cp"},          # + CLB duoc gan (ke ca chua duyet / chua OPEN)
                    "s1": O1_CLUBS_MEMBER, "s2": O1_CLUBS_MEMBER, "s4": O1_CLUBS_MEMBER, "p1": O1_CLUBS_MEMBER,
                    "s3": {"L3"}}),
    "club_staff": ("club_id || ':' || user_id", {"a1": {"L1:c1", "SU:c1", "cs:c1", "cp:c1", "LD:c1"}, "c1": {"L1:c1", "SU:c1", "cs:c1", "cp:c1", "LD:c1"},
                                                  "z1": {"L1:c1", "SU:c1", "cs:c1", "cp:c1", "LD:c1"}}),
    "reserve_group": ("id", {"a1": {"rg1"}, "c1": {"rg1"}, "z1": {"rg1"}}),
    "reserve_member": ("group_id || ':' || membership_id", {}),            # xem rieng (admin)
    "registration": ("id", {"a1": {"r1", "r2", "r4", "rC"}, "a2": {"r3"}, "z1": {"r1", "r2", "r4", "rC", "r3"},
                            "s1": {"r1", "rC"}, "s2": {"r2"}, "s3": {"r3"}, "s4": {"r4"}, "p1": {"r1", "rC"}}),
    "preference": ("registration_id || ':' || club_id", {
        "a1": {"r1:L1", "r1:F1", "r2:L1", "r2:L2", "rC:LC"}, "a2": {"r3:L3"},
        "z1": {"r1:L1", "r1:F1", "r2:L1", "r2:L2", "rC:LC", "r3:L3"},
        "s1": {"r1:L1", "r1:F1", "rC:LC"}, "s2": {"r2:L1", "r2:L2"}, "s3": {"r3:L3"}, "p1": {"r1:L1", "r1:F1", "rC:LC"}}),
    "medal": ("registration_id || ':' || club_id", {"a1": {"r1:L1", "rC:LC"}, "z1": {"r1:L1", "rC:LC"}, "s1": {"r1:L1", "rC:LC"},
                                                   "p1": {"r1:L1", "rC:LC"}}),
}


@pytest.mark.parametrize("table", list(READS))
@pytest.mark.parametrize("actor", ACTORS)
def test_doc_w3(pg, table, actor):  # noqa: F811
    expr, exp = READS[table]
    got = pg.read(actor, table, expr) or set()
    want = exp.get(actor, set())
    if table == "reserve_member":
        want = {"rg1:" + "m1"} if actor in ("a1", "z1") else set()
        got = {x.split(":")[0] + ":m1" for x in got}
    assert got == want, "%s doc %s: duoc %s, mong doi %s" % (actor, table, sorted(got), sorted(want))


# so dem (chi phieu DA NOP): r1 va r2 deu da nop -> L1:2, F1:1, L2:1; rC -> LC:1
DEMAND_ALL = {"F1:1", "L1:2", "L2:1", "S1:0", "SU:0", "F2:0", "LC:1", "LD:0", "FD:0", "cs:0", "cp:0", "L3:1"}
DEMAND = {
    "a1": {x for x in DEMAND_ALL if x.split(":")[0] != "L3"},
    "a2": {"L3:1"},
    "z1": DEMAND_ALL,
    "c1": {"F1:1", "L1:2", "L2:1", "S1:0", "SU:0", "F2:0", "LC:1", "LD:0", "FD:0", "cs:0", "cp:0"},   # duoc gan + da duyet tu OPEN
    "s1": {"F1:1", "L1:2", "L2:1", "S1:0", "F2:0", "LC:1", "LD:0", "FD:0"},
    "s2": {"F1:1", "L1:2", "L2:1", "S1:0", "F2:0", "LC:1", "LD:0", "FD:0"},
    "s4": {"F1:1", "L1:2", "L2:1", "S1:0", "F2:0", "LC:1", "LD:0", "FD:0"},
    "p1": {"F1:1", "L1:2", "L2:1", "S1:0", "F2:0", "LC:1", "LD:0", "FD:0"},
    "s3": {"L3:1"},
}


@pytest.mark.parametrize("actor", ACTORS)
def test_club_demand(pg, actor):  # noqa: F811
    got = pg.read(actor, "club_demand", "club_id || ':' || chosen") or set()
    assert got == DEMAND.get(actor, set()), "%s: %s" % (actor, sorted(got))


def test_ban_nhap_khong_duoc_dem(pg):  # noqa: F811
    """Chuyen phieu da nop (r2) ve nhap: so dem cua L1 giam tu 2 xuong 1 (nhap khong tinh vao nhu cau)."""
    rc, out, err = _as(pg, "s2", _sub("update public.registration set status = 'draft' where id = '%(r2)s';"),
                       "select 'L1=' || chosen from public.club_demand where club_id = '%s';" % G["L1"])
    assert rc == 0, err
    assert out.endswith("L1=1")


def test_medal_them_cung_nguyen_vong_cho_clb_gioi_han(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", "", _sub(
        "insert into public.preference (registration_id, term_id, day_id, club_id, rank) values ('%(r1)s', '%(TO)s', '%(d1)s', '%(L2)s', 3); "
        "insert into public.medal (registration_id, term_id, day_id, club_id, medal) values ('%(r1)s', '%(TO)s', '%(d1)s', '%(L2)s', 'SILVER'); "
        "select 'n=' || count(*) from public.medal where registration_id = '%(r1)s';"))
    assert rc == 0, err
    assert out.endswith("n=2")


def test_reserve_member_admin_thay_staff_khong(pg):  # noqa: F811
    assert pg.read("a1", "reserve_member", "group_id") == {"rg1"}
    assert pg.read("c1", "reserve_member", "group_id") in (None, set())
    assert pg.read("s1", "reserve_member", "group_id") in (None, set())


# ------------------------------------------------------------------ ghi
def _ins_club(term, day, **kw):
    c = dict(name="Moi", type="LIMITED", capacity=5, created_by=U["a1"])
    c.update(kw)
    cap = "null" if c["capacity"] is None else str(c["capacity"])
    return ("insert into public.club (term_id, day_id, name, type, capacity, created_by) values ('%s','%s','%s','%s',%s,'%s')"
            % (G[term], G[day], c["name"], c["type"], cap, c["created_by"]))


def _ins_reg(term, member_of, status="draft"):
    return ("insert into public.registration (term_id, membership_id, status) values ('%s', (select id from public.membership "
            "where user_id = '%s' and role = 'student' limit 1), '%s')" % (G[term], U[member_of], status))


def _ins_pref(reg, term, day, club, rank):
    return ("insert into public.preference (registration_id, term_id, day_id, club_id, rank) values ('%s','%s','%s','%s',%d)"
            % (G[reg], G[term], G[day], G[club], rank))


def _ins_medal(reg, term, day, club, medal):
    return ("insert into public.medal (registration_id, term_id, day_id, club_id, medal) values ('%s','%s','%s','%s','%s')"
            % (G[reg], G[term], G[day], G[club], medal))


def _ins_staff(club, user):
    return "insert into public.club_staff (club_id, user_id) values ('%s', '%s')" % (G[club], U[user])


def _up(table, sets, ident):
    return _upd(table, sets, "id = '%s'" % G[ident])


def _term_ins(org, **kw):
    cols = "org_id, name" + "".join(", " + k for k in kw)
    vals = "'%s', 'Hoc ky moi'" % org + "".join(", " + (("'%s'" % G[v[1:]]) if str(v).startswith("@") else str(v)) for v in kw.values())
    return "insert into public.term (%s) values (%s)" % (cols, vals)


WRITES = [
    # --- term: tao
    ("term: admin tao hoc ky", "a1", _term_ins(ORG1), True),
    ("term: admin tao hoc ky cho truong khac", "a1", _term_ins(ORG2), False),
    ("term: admin dat thang phase OPEN khi tao", "a1", _term_ins(ORG1, phase="'OPEN'"), False),
    ("term: admin sao chep tu hoc ky cung truong", "a1", _term_ins(ORG1, copied_from="@TS"), True),
    ("term: admin sao chep tu hoc ky truong khac", "a1", _term_ins(ORG1, copied_from="@T2"), False),
    ("term: admin O2 sao chep hoc ky O1", "a2", _term_ins(ORG2, copied_from="@TS"), False),
    ("term: PA tao hoc ky", "z1", _term_ins(ORG2), True),
    ("term: PA sao chep xuyen truong", "z1", _term_ins(ORG2, copied_from="@TS"), False),
    ("term: club_staff tao", "c1", _term_ins(ORG1), False),
    ("term: hoc sinh tao", "s1", _term_ins(ORG1), False),
    ("term: admin cho duyet tao", "x1", _term_ins(ORG1), False),
    ("term: phu huynh tao", "p1", _term_ins(ORG1), False),
    # --- term: sua
    ("term: admin sua ten", "a1", _up("term", "name = 'Ten moi'", "TS"), True),
    ("term: admin sua han chot khi dang OPEN", "a1", _up("term", "closes_at = now() + interval '9 days'", "TO"), True),
    ("term: admin sua engine_config khi SETUP", "a1", _up("term", "engine_config = '{\"mode\":\"fa\"}'", "TS"), True),
    ("term: admin sua engine_config khi OPEN", "a1", _up("term", "engine_config = '{\"mode\":\"fa\"}'", "TO"), False),
    ("term: admin doi phase truc tiep SETUP -> PRECHECK", "a1", _up("term", "phase = 'PRECHECK'", "TS"), False),
    ("term: admin nhay phase truc tiep SETUP -> ARCHIVED", "a1", _up("term", "phase = 'ARCHIVED'", "TS"), False),
    ("term: admin ha phase OPEN -> SETUP", "a1", _up("term", "phase = 'SETUP'", "TO"), False),
    ("term: admin doi phase_changed_at", "a1", _up("term", "phase_changed_at = now() - interval '9 days'", "TO"), False),
    ("term: admin tu dat allocation_done_at", "a1", _up("term", "allocation_done_at = now()", "TO"), False),
    ("term: admin doi org_id", "a1", _up("term", "org_id = '%s'" % ORG2, "TS"), False),
    ("term: admin doi copied_from", "a1", _up("term", "copied_from = '%s'" % G["TP"], "TS"), False),
    ("term: PA doi phase truc tiep", "z1", _up("term", "phase = 'PRECHECK'", "TS"), False),
    ("term: admin truong khac sua", "a2", _up("term", "name = 'x'", "TS"), False),
    ("term: club_staff sua", "c1", _up("term", "name = 'x'", "TS"), False),
    ("term: hoc sinh sua", "s1", _up("term", "name = 'x'", "TO"), False),
    ("term: admin cho duyet sua", "x1", _up("term", "name = 'x'", "TS"), False),
    # --- term: xoa
    ("term: admin xoa hoc ky SETUP", "a1", "delete from public.term where id = '%s'" % G["TS"], True),
    ("term: admin xoa hoc ky OPEN", "a1", "delete from public.term where id = '%s'" % G["TO"], False),
    ("term: admin xoa hoc ky PRECHECK", "a1", "delete from public.term where id = '%s'" % G["TP"], False),
    ("term: admin truong khac xoa", "a2", "delete from public.term where id = '%s'" % G["TS"], False),
    ("term: club_staff xoa", "c1", "delete from public.term where id = '%s'" % G["TS"], False),
    # --- session_day
    ("day: admin them buoi (SETUP)", "a1", "insert into public.session_day (term_id, label) values ('%s', 'T4')" % G["TS"], True),
    ("day: admin them buoi (PRECHECK)", "a1", "insert into public.session_day (term_id, label) values ('%s', 'T4')" % G["TP"], True),
    ("day: admin them buoi khi OPEN", "a1", "insert into public.session_day (term_id, label) values ('%s', 'T4')" % G["TO"], False),
    ("day: admin them buoi cho hoc ky truong khac", "a1", "insert into public.session_day (term_id, label) values ('%s', 'T4')" % G["T2"], False),
    ("day: trung nhan buoi", "a1", "insert into public.session_day (term_id, label) values ('%s', 'T2')" % G["TS"], False),
    ("day: weekday ngoai 1-7", "a1", "insert into public.session_day (term_id, label, weekday) values ('%s', 'T9', 9)" % G["TS"], False),
    ("day: club_staff them buoi", "c1", "insert into public.session_day (term_id, label) values ('%s', 'T4')" % G["TS"], False),
    ("day: hoc sinh them buoi", "s1", "insert into public.session_day (term_id, label) values ('%s', 'T4')" % G["TO"], False),
    ("day: admin sua nhan (SETUP)", "a1", _up("session_day", "label = 'Moi'", "dS"), True),
    ("day: admin sua nhan khi OPEN", "a1", _up("session_day", "label = 'Moi'", "d1"), False),
    ("day: admin chuyen buoi sang hoc ky khac", "a1", _up("session_day", "term_id = '%s'" % G["TP"], "dS"), False),
    ("day: admin xoa buoi (SETUP)", "a1", "delete from public.session_day where id = '%s'" % G["dS"], True),
    ("day: admin xoa buoi khi OPEN", "a1", "delete from public.session_day where id = '%s'" % G["d1"], False),
    ("day: club_staff xoa", "c1", "delete from public.session_day where id = '%s'" % G["dS"], False),
    # --- club: tao
    ("club: admin tao CLB (SETUP)", "a1", _ins_club("TS", "dS"), True),
    ("club: admin tao CLB gia created_by", "a1", _ins_club("TS", "dS", created_by=U["a2"]), False),
    ("club: admin tao CLB khi OPEN", "a1", _ins_club("TO", "d1"), False),
    ("club: admin tao CLB khi CLOSED", "a1", _ins_club("TC", "dC", created_by=U["a1"]), False),
    ("club: admin tao CLB voi buoi cua hoc ky khac", "a1", _ins_club("TS", "d1"), False),
    ("club: admin tao CLB cho hoc ky truong khac", "a1", _ins_club("T2", "d3"), False),
    ("club: FREE co chi tieu", "a1", _ins_club("TS", "dS", type="FREE", capacity=10), False),
    ("club: FREE khong chi tieu", "a1", _ins_club("TS", "dS", type="FREE", capacity=None), True),
    ("club: LIMITED chi tieu 0", "a1", _ins_club("TS", "dS", capacity=0), False),
    ("club: LIMITED khong chi tieu", "a1", _ins_club("TS", "dS", capacity=None), False),
    ("club: loai la", "a1", _ins_club("TS", "dS", type="OPEN"), False),
    ("club: admin tao SELECTIVE", "a1", _ins_club("TS", "dS", type="SELECTIVE", capacity=3), True),
    ("club: club_staff tao CLB", "c1", _ins_club("TS", "dS", created_by=U["c1"]), False),
    ("club: hoc sinh tao CLB", "s1", _ins_club("TO", "d1", created_by=U["s1"]), False),
    ("club: admin truong khac tao CLB", "a2", _ins_club("TS", "dS", created_by=U["a2"]), False),
    ("club: PA tao CLB", "z1", _ins_club("TS", "dS", created_by=U["z1"]), True),
    # --- club: sua (staff + admin)
    ("club: staff sua mo ta khi OPEN", "c1", _up("club", "description = 'mo ta'", "L1"), True),
    ("club: staff sua anh khi OPEN", "c1", _up("club", "photo_path = 'a.jpg'", "L1"), True),
    ("club: staff sua ten khi OPEN", "c1", _up("club", "name = 'Moi'", "L1"), False),
    ("club: staff doi loai khi OPEN", "c1", _up("club", "type = 'FREE', capacity = null", "L1"), False),
    ("club: staff doi chi tieu khi OPEN", "c1", _up("club", "capacity = 9", "L1"), False),
    ("club: admin doi chi tieu khi OPEN", "a1", _up("club", "capacity = 9", "L1"), False),
    ("club: admin doi loai khi OPEN", "a1", _up("club", "type = 'SELECTIVE'", "L1"), False),
    ("club: admin doi buoi khi OPEN", "a1", _up("club", "day_id = '%s'" % G["d2"], "L1"), False),
    ("club: admin duyet SELECTIVE khi OPEN", "a1", _up("club", "approved = true", "SU"), False),
    ("club: staff sua CLB khong duoc gan", "c1", _up("club", "description = 'x'", "L2"), False),
    ("club: staff sua CLB truong khac", "c1", _up("club", "description = 'x'", "L3"), False),
    ("club: staff sua ten khi SETUP", "c1", _up("club", "name = 'Moi'", "cs"), True),
    ("club: staff doi chi tieu khi SETUP", "c1", _up("club", "capacity = 7", "cs"), True),
    ("club: staff doi sang SELECTIVE khi SETUP -> can duyet lai", "c1", _up("club", "type = 'SELECTIVE'", "cs"), True),
    ("club: staff tu duyet SELECTIVE", "c1", _up("club", "approved = true", "cp"), False),
    ("club: admin duyet SELECTIVE khi PRECHECK", "a1", _up("club", "approved = true", "cp"), True),
    ("club: admin truong khac duyet", "a2", _up("club", "approved = true", "cp"), False),
    ("club: staff doi cp sang LIMITED", "c1", _up("club", "type = 'LIMITED'", "cp"), True),
    ("club: admin doi term_id cua CLB", "a1", _up("club", "term_id = '%s'" % G["TP"], "cs"), False),
    ("club: admin doi created_by", "a1", _up("club", "created_by = '%s'" % U["a2"], "cs"), False),
    ("club: hoc sinh sua CLB", "s1", _up("club", "description = 'x'", "L1"), False),
    ("club: phu huynh sua CLB", "p1", _up("club", "description = 'x'", "L1"), False),
    # --- club: DEMAND_REVIEW (chi tang)
    ("club: staff tang chi tieu trong DEMAND_REVIEW", "c1", _up("club", "capacity = 8", "LD"), True),
    ("club: admin tang chi tieu trong DEMAND_REVIEW", "a1", _up("club", "capacity = 8", "LD"), True),
    ("club: giu nguyen chi tieu trong DEMAND_REVIEW", "a1", _up("club", "capacity = 5", "LD"), True),
    ("club: staff giam chi tieu trong DEMAND_REVIEW", "c1", _up("club", "capacity = 4", "LD"), False),
    ("club: admin giam chi tieu trong DEMAND_REVIEW", "a1", _up("club", "capacity = 4", "LD"), False),
    ("club: doi ten trong DEMAND_REVIEW", "a1", _up("club", "name = 'x'", "LD"), False),
    ("club: doi loai trong DEMAND_REVIEW", "a1", _up("club", "type = 'FREE', capacity = null", "LD"), False),
    ("club: tang so nhom FREE trong DEMAND_REVIEW", "a1", _up("club", "max_groups = 4", "FD"), True),
    ("club: giam so nhom FREE trong DEMAND_REVIEW", "a1", _up("club", "max_groups = 1", "FD"), False),
    ("club: FREE bo gioi han nhom trong DEMAND_REVIEW (null = vo han = tang)", "a1", _up("club", "max_groups = null", "FD"), True),
    ("club: doi chi tieu khi CLOSED", "a1", _up("club", "capacity = 9", "LC"), False),
    # --- club: xoa
    ("club: admin xoa CLB (SETUP)", "a1", "delete from public.club where id = '%s'" % G["cs"], True),
    ("club: admin xoa CLB khi OPEN", "a1", "delete from public.club where id = '%s'" % G["L2"], False),
    ("club: staff xoa CLB", "c1", "delete from public.club where id = '%s'" % G["cs"], False),
    ("club: admin truong khac xoa", "a2", "delete from public.club where id = '%s'" % G["cs"], False),
    # --- club_staff
    ("staff: admin gan club_staff vao CLB", "a1", _ins_staff("L2", "c1"), True),
    ("staff: admin gan hoc sinh lam staff", "a1", _ins_staff("L2", "s1"), False),
    ("staff: admin gan admin cho duyet lam staff", "a1", _ins_staff("L2", "x1"), False),
    ("staff: admin gan nguoi la lam staff", "a1", _ins_staff("L2", "o1"), False),
    ("staff: admin gan staff vao CLB truong khac", "a1", _ins_staff("L3", "c1"), False),
    ("staff: admin truong khac gan", "a2", _ins_staff("L2", "c1"), False),
    ("staff: admin truong khac gan staff truong minh vao CLB O1", "a2", _ins_staff("L2", "a2"), False),
    ("staff: staff tu gan vao CLB khac", "c1", _ins_staff("L2", "c1"), False),
    ("staff: hoc sinh tu gan", "s1", _ins_staff("L2", "s1"), False),
    ("staff: admin go staff", "a1", "delete from public.club_staff where club_id = '%s'" % G["L1"], True),
    ("staff: staff tu go", "c1", "delete from public.club_staff where club_id = '%s'" % G["L1"], False),
    ("staff: admin truong khac go", "a2", "delete from public.club_staff where club_id = '%s'" % G["L1"], False),
    # --- reserve
    ("reserve: admin tao nhom", "a1", "insert into public.reserve_group (term_id, name) values ('%s', 'Moi')" % G["TO"], True),
    ("reserve: admin tao nhom khi DEMAND_REVIEW", "a1", "insert into public.reserve_group (term_id, name) values ('%s', 'Moi')" % G["TD"], True),
    ("reserve: admin tao nhom khi CLOSED", "a1", "insert into public.reserve_group (term_id, name) values ('%s', 'Moi')" % G["TC"], True),
    ("reserve: staff tao nhom", "c1", "insert into public.reserve_group (term_id, name) values ('%s', 'Moi')" % G["TO"], False),
    ("reserve: hoc sinh tao nhom", "s1", "insert into public.reserve_group (term_id, name) values ('%s', 'Moi')" % G["TO"], False),
    ("reserve: admin truong khac tao nhom", "a2", "insert into public.reserve_group (term_id, name) values ('%s', 'Moi')" % G["TO"], False),
    ("reserve: admin doi ten nhom", "a1", _up("reserve_group", "name = 'Moi'", "rg1"), True),
    ("reserve: admin chuyen nhom sang hoc ky khac", "a1", _up("reserve_group", "term_id = '%s'" % G["TD"], "rg1"), False),
    ("reserve: admin them hoc sinh vao nhom", "a1", "insert into public.reserve_member (group_id, term_id, membership_id) select '%s', '%s', id "
     "from public.membership where user_id = '%s' and role = 'student'" % (G["rg1"], G["TO"], U["s2"]), True),
    ("reserve: admin them staff vao nhom", "a1", "insert into public.reserve_member (group_id, term_id, membership_id) select '%s', '%s', id "
     "from public.membership where user_id = '%s' and role = 'club_staff'" % (G["rg1"], G["TO"], U["c1"]), False),
    ("reserve: admin them hoc sinh truong khac", "a1", "insert into public.reserve_member (group_id, term_id, membership_id) select '%s', '%s', id "
     "from public.membership where user_id = '%s' and role = 'student'" % (G["rg1"], G["TO"], U["s3"]), False),
    ("reserve: admin gia term_id cua thanh vien", "a1", "insert into public.reserve_member (group_id, term_id, membership_id) select '%s', '%s', id "
     "from public.membership where user_id = '%s' and role = 'student'" % (G["rg1"], G["TC"], U["s2"]), False),
    ("reserve: staff them thanh vien", "c1", "insert into public.reserve_member (group_id, term_id, membership_id) select '%s', '%s', id "
     "from public.membership where user_id = '%s' and role = 'student'" % (G["rg1"], G["TO"], U["s2"]), False),
    ("reserve: admin go thanh vien", "a1", "delete from public.reserve_member where group_id = '%s'" % G["rg1"], True),
    ("reserve: hoc sinh go thanh vien", "s1", "delete from public.reserve_member where group_id = '%s'" % G["rg1"], False),
    ("reserve: admin xoa nhom", "a1", "delete from public.reserve_group where id = '%s'" % G["rg1"], True),
    # --- registration: tao
    ("reg: HS dang ky (nhap) khi OPEN", "s5", _ins_reg("TO", "s5", "draft"), True),
    ("reg: HS nop thang khi OPEN", "s5", _ins_reg("TO", "s5", "submitted"), True),
    ("reg: HS dang ky lan hai (trung)", "s4", _ins_reg("TO", "s4"), False),
    ("reg: HS dang ky thay HS khac", "s4", _ins_reg("TO", "s5"), False),
    ("reg: HS dang ky khi CLOSED", "s5", _ins_reg("TC", "s5"), False),
    ("reg: HS dang ky khi SETUP", "s5", _ins_reg("TS", "s5"), False),
    ("reg: HS dang ky khi PRECHECK", "s5", _ins_reg("TP", "s5"), False),
    ("reg: HS dang ky khi DEMAND_REVIEW", "s5", _ins_reg("TD", "s5"), False),
    ("reg: HS O1 dang ky vao hoc ky O2", "s5", _ins_reg("T2", "s5"), False),
    ("reg: HS O2 dang ky vao hoc ky O1 (OPEN)", "s3", _ins_reg("TO", "s3"), False),
    ("reg: admin dang ky ho HS", "a1", _ins_reg("TO", "s5"), False),
    ("reg: PA dang ky ho HS", "z1", _ins_reg("TO", "s5"), False),
    ("reg: staff dang ky ho HS", "c1", _ins_reg("TO", "s5"), False),
    ("reg: phu huynh dang ky ho con", "p1", _ins_reg("TO", "s5"), False),
    ("reg: HS tu dat version", "s5", "insert into public.registration (term_id, membership_id, version) values ('%s', (select id from public.membership "
     "where user_id = '%s' and role = 'student'), 99)" % (G["TO"], U["s5"]), False),
    # --- registration: sua / xoa
    ("reg: HS doi trang thai phieu cua minh khi OPEN", "s1", _up("registration", "status = 'draft'", "r1"), True),
    ("reg: HS sua phieu cua minh khi CLOSED", "s1", _up("registration", "status = 'draft'", "rC"), False),
    ("reg: HS sua phieu cua HS khac", "s1", _up("registration", "status = 'draft'", "r2"), False),
    ("reg: admin sua phieu", "a1", _up("registration", "status = 'draft'", "r1"), False),
    ("reg: PA sua phieu", "z1", _up("registration", "status = 'draft'", "r1"), False),
    ("reg: staff sua phieu", "c1", _up("registration", "status = 'draft'", "r1"), False),
    ("reg: phu huynh sua phieu cua con", "p1", _up("registration", "status = 'draft'", "r1"), False),
    ("reg: HS tu doi version", "s1", _up("registration", "version = 50", "r1"), False),
    ("reg: HS tu doi submitted_at", "s1", _up("registration", "submitted_at = now() - interval '9 days'", "r1"), False),
    ("reg: HS doi term_id cua phieu", "s1", _up("registration", "term_id = '%s'" % G["TC"], "r1"), False),
    ("reg: HS doi membership_id cua phieu", "s1", _up("registration", "membership_id = (select id from public.membership where user_id = '%s' "
                                                      "and role = 'student')" % U["s2"], "r1"), False),
    ("reg: HS xoa nhap cua minh", "s4", "delete from public.registration where id = '%s'" % G["r4"], True),
    ("reg: HS xoa phieu da nop", "s1", "delete from public.registration where id = '%s'" % G["r1"], False),
    ("reg: HS xoa nhap cua HS khac", "s1", "delete from public.registration where id = '%s'" % G["r4"], False),
    ("reg: admin xoa", "a1", "delete from public.registration where id = '%s'" % G["r4"], False),
    # --- preference
    ("pref: HS them nguyen vong", "s1", _ins_pref("r1", "TO", "d1", "L2", 3), True),
    ("pref: HS them CLB chua duyet", "s1", _ins_pref("r1", "TO", "d1", "SU", 3), False),
    ("pref: HS them CLB dung (da duyet SELECTIVE)", "s1", _ins_pref("r1", "TO", "d1", "S1", 3), True),
    ("pref: HS them CLB sai buoi (day_id khong khop)", "s1", _ins_pref("r1", "TO", "d2", "L2", 3), False),
    ("pref: HS them CLB cua hoc ky khac", "s1", _ins_pref("r1", "TO", "d3", "L3", 3), False),
    ("pref: HS gia term_id", "s1", _ins_pref("r1", "TC", "dC", "LC", 3), False),
    ("pref: HS them vao phieu cua HS khac", "s1", _ins_pref("r2", "TO", "d1", "S1", 3), False),
    ("pref: HS them khi CLOSED", "s1", _ins_pref("rC", "TC", "dC", "LC", 3).replace("LC", "LC"), False),
    ("pref: HS them CLB da co", "s1", _ins_pref("r1", "TO", "d1", "L1", 3), False),
    ("pref: rank 0", "s1", _ins_pref("r1", "TO", "d1", "L2", 0), False),
    ("pref: rank 11", "s1", _ins_pref("r1", "TO", "d1", "L2", 11), False),
    ("pref: rank 10", "s1", _ins_pref("r1", "TO", "d1", "L2", 10), True),
    ("pref: admin them nguyen vong ho HS", "a1", _ins_pref("r1", "TO", "d1", "L2", 3), False),
    ("pref: PA them nguyen vong", "z1", _ins_pref("r1", "TO", "d1", "L2", 3), False),
    ("pref: staff them nguyen vong", "c1", _ins_pref("r1", "TO", "d1", "L2", 3), False),
    ("pref: phu huynh them nguyen vong", "p1", _ins_pref("r1", "TO", "d1", "L2", 3), False),
    ("pref: HS doi rank", "s1", "update public.preference set rank = 5 where registration_id = '%s' and club_id = '%s'" % (G["r1"], G["F1"]), True),
    ("pref: HS doi rank khi CLOSED", "s1", "update public.preference set rank = 5 where registration_id = '%s'" % G["rC"], False),
    ("pref: HS doi rank cua HS khac", "s1", "update public.preference set rank = 5 where registration_id = '%s'" % G["r2"], False),
    ("pref: HS doi club_id", "s1", "update public.preference set club_id = '%s' where registration_id = '%s' and club_id = '%s'"
     % (G["L2"], G["r1"], G["F1"]), False),
    ("pref: HS doi registration_id", "s1", "update public.preference set registration_id = '%s' where registration_id = '%s' and club_id = '%s'"
     % (G["r4"], G["r1"], G["F1"]), False),
    ("pref: HS xoa nguyen vong", "s1", "delete from public.preference where registration_id = '%s' and club_id = '%s'" % (G["r1"], G["F1"]), True),
    ("pref: HS xoa nguyen vong khi CLOSED", "s1", "delete from public.preference where registration_id = '%s'" % G["rC"], False),
    ("pref: HS xoa nguyen vong cua HS khac", "s1", "delete from public.preference where registration_id = '%s'" % G["r2"], False),
    ("pref: admin xoa nguyen vong", "a1", "delete from public.preference where registration_id = '%s'" % G["r1"], False),
    # --- medal
    ("medal: HS dat huy chuong cho CLB Tu do", "s1", _ins_medal("r1", "TO", "d1", "F1", "SILVER"), False),
    ("medal: HS dat huy chuong cho CLB khong co trong nguyen vong", "s1", _ins_medal("r1", "TO", "d1", "L2", "SILVER"), False),
    ("medal: HS dat huy chuong sai buoi", "s1", _ins_medal("r1", "TO", "d2", "L1", "SILVER"), False),
    ("medal: HS dat huy chuong la", "s1", _ins_medal("r1", "TO", "d1", "L1", "PLATINUM"), False),
    ("medal: HS dat huy chuong cho phieu HS khac", "s1", _ins_medal("r2", "TO", "d1", "L2", "SILVER"), False),
    ("medal: admin dat ho HS", "a1", _ins_medal("r2", "TO", "d1", "L2", "SILVER"), False),
    ("medal: staff dat ho HS", "c1", _ins_medal("r2", "TO", "d1", "L2", "SILVER"), False),
    ("medal: HS doi vang -> dong", "s1", "update public.medal set medal = 'BRONZE', is_default = false where registration_id = '%s'" % G["r1"], True),
    ("medal: HS doi huy chuong khi CLOSED", "s1", "update public.medal set medal = 'BRONZE' where registration_id = '%s'" % G["rC"], False),
    ("medal: HS doi huy chuong cua HS khac", "s2", "update public.medal set medal = 'BRONZE' where registration_id = '%s'" % G["r1"], False),
    ("medal: HS doi club_id cua huy chuong", "s1", "update public.medal set club_id = '%s' where registration_id = '%s'" % (G["F1"], G["r1"]), False),
    ("medal: HS xoa huy chuong khi CLOSED", "s1", "delete from public.medal where registration_id = '%s'" % G["rC"], False),
    ("medal: HS xoa huy chuong", "s1", "delete from public.medal where registration_id = '%s'" % G["r1"], True),
    ("medal: HS khac xoa huy chuong", "s2", "delete from public.medal where registration_id = '%s'" % G["r1"], False),
    ("medal: phu huynh xoa huy chuong", "p1", "delete from public.medal where registration_id = '%s'" % G["r1"], False),
    ("medal: xoa nguyen vong keo theo huy chuong", "s1", "delete from public.preference where registration_id = '%s' and club_id = '%s'" % (G["r1"], G["L1"]), True),
    # --- anon
    ("anon: tao hoc ky", "anon", _term_ins(ORG1), False),
    ("anon: sua phase", "anon", _up("term", "phase = 'OPEN'", "TS"), False),
    ("anon: dang ky", "anon", _ins_reg("TO", "s4"), False),
]


@pytest.mark.parametrize("ten,actor,dml,expect", WRITES, ids=[w[0] for w in WRITES])
def test_ghi_w3(pg, ten, actor, dml, expect):  # noqa: F811
    assert pg.changes(actor, dml) is expect


def test_ten_ca_ghi_khong_trung(pg):  # noqa: F811
    assert len({w[0] for w in WRITES}) == len(WRITES)


# ------------------------------------------------------------------ chuyen_giai_doan: phan quyen, bang chuyen, dieu kien
def _goi(pg, actor, term, to, pre_su=""):  # noqa: F811
    """Goi chuyen_giai_doan voi vai `actor`; tra (json, phase_sau, so_dong_nhat_ky)."""
    rc, out, err = _as(pg, actor, pre_su, "select public.chuyen_giai_doan('%s', '%s')::text;" % (G[term], to) +
                       "reset role; select phase from public.term where id = '%s';" % G[term] +
                       "select count(*) from public.audit_log where action = 'chuyen_giai_doan' and entity_id = '%s';" % G[term])
    return rc, out, err


def _json_va_phase(out):
    import json
    lines = out.splitlines()
    return json.loads(lines[-3]), lines[-2], int(lines[-1])


def test_chuyen_hop_le_ghi_nhat_ky_va_dat_moc_gio(pg):  # noqa: F811
    rc, out, err = _goi(pg, "a1", "TS", "PRECHECK")
    assert rc == 0, err
    j, phase, n = _json_va_phase(out)
    assert j["ok"] is True and j["errors"] == [] and j["data"]["phase"] == "PRECHECK"
    assert phase == "PRECHECK" and n == 1
    rc, out, err = _as(pg, "a1", "", _sub("select public.chuyen_giai_doan('%(TS)s', 'PRECHECK'); reset role; "
                                          "select 'actor=' || (actor_id = '%(a1)s')::text || ' org=' || (org_id = '%(O1)s')::text || ' before=' || "
                                          "(before ->> 'phase') || ' after=' || (after ->> 'phase') from public.audit_log "
                                          "where action = 'chuyen_giai_doan' order by id desc limit 1;"))
    assert rc == 0, err
    assert out.endswith("actor=true org=true before=SETUP after=PRECHECK")


@pytest.mark.parametrize("actor", ["s1", "s4", "c1", "a2", "x1", "p1", "o1", "n1", "z1"])
def test_chuyen_chi_admin_cua_truong_hoac_PA(pg, actor):  # noqa: F811
    rc, out, err = _goi(pg, actor, "TS", "PRECHECK")
    assert rc == 0, err
    j, phase, n = _json_va_phase(out)
    if actor == "z1":
        assert j["ok"] is True and phase == "PRECHECK" and n == 1
    else:
        assert j["ok"] is False and [e["code"] for e in j["errors"]] == ["khong_du_quyen"]
        assert phase == "SETUP" and n == 0


def test_chuyen_anon_khong_goi_duoc(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", _sub("select public.chuyen_giai_doan('%(TS)s', 'PRECHECK');"))
    assert rc != 0


def test_chuyen_truong_chua_hoat_dong(pg):  # noqa: F811
    rc, out, err = _goi(pg, "a1", "TS", "PRECHECK", pre_su="update public.organization set status = 'suspended' where id = '%s';" % ORG1)
    assert rc == 0, err
    j, phase, _ = _json_va_phase(out)
    assert j["ok"] is False and j["errors"][0]["code"] == "truong_chua_hoat_dong" and phase == "SETUP"


def test_chuyen_nhay_coc_bi_tu_choi(pg):  # noqa: F811
    rc, out, err = _goi(pg, "a1", "TS", "OPEN")
    assert rc == 0, err
    j, phase, n = _json_va_phase(out)
    assert j["errors"] == [{"code": "chuyen_khong_hop_le", "params": {"tu": "SETUP", "den": "OPEN"}}]
    assert phase == "SETUP" and n == 0
    rc, out, _ = _goi(pg, "a1", "TS", "KHONG_CO")
    assert _json_va_phase(out)[0]["errors"][0]["code"] == "chuyen_khong_hop_le"


def test_chuyen_setup_can_ngay_va_clb(pg):  # noqa: F811
    pre = ("insert into public.term (id, org_id, name) values ('%s', '%s', 'Rong');" % (G["TS"][:-2] + "ff", ORG1))
    rc, out, err = _as(pg, "a1", pre, "select public.chuyen_giai_doan('%s', 'PRECHECK')::text;" % (G["TS"][:-2] + "ff"))
    assert rc == 0, err
    import json
    j = json.loads(out.splitlines()[-1])
    assert sorted(e["code"] for e in j["errors"]) == ["chua_co_clb", "chua_co_ngay"]


def test_chuyen_precheck_open_liet_ke_moi_loi(pg):  # noqa: F811
    rc, out, err = _goi(pg, "a1", "TP", "OPEN")
    assert rc == 0, err
    j, phase, _ = _json_va_phase(out)
    codes = sorted(e["code"] for e in j["errors"])
    # ngay T2 chi co 1 CLB Tuyen chon chua duyet, chi tieu 2 < 4 hoc sinh dang hoat dong cua O1 (s1, s2, s4... xem dem)
    assert "ngay_thieu_clb_tu_do" in codes and "tuyen_chon_chua_duyet" in codes and "ngay_thieu_suc_chua" in codes
    assert phase == "PRECHECK"
    thieu = next(e for e in j["errors"] if e["code"] == "ngay_thieu_suc_chua")
    assert thieu["params"]["ngay"] == "T2" and thieu["params"]["suc_chua"] == 2 and thieu["params"]["can"] >= 3


def test_chuyen_precheck_open_thanh_cong_khi_du_dieu_kien(pg):  # noqa: F811
    fix = _sub("""
        insert into public.club (term_id, day_id, name, type, capacity, room_capacity, created_by)
          values ('%(TP)s', '%(dP)s', 'Tu do', 'FREE', null, 30, '%(a1)s');
        update public.club set approved = true, setup_answers = '{"diem_san":"6","loai_thu_thach":"TRAC_NGHIEM"}' where id = '%(cp)s';
        update public.organization set data_consent_signed_at = now() where id = '%(O1)s';""")  # A5: truong da ky
    rc, out, err = _goi(pg, "a1", "TP", "OPEN", pre_su=fix)
    assert rc == 0, err
    j, phase, _ = _json_va_phase(out)
    assert j["ok"] is True, j
    assert phase == "OPEN"


def test_chuyen_precheck_thieu_thu_thach(pg):  # noqa: F811
    fix = _sub("""
        insert into public.club (term_id, day_id, name, type, capacity, room_capacity, created_by)
          values ('%(TP)s', '%(dP)s', 'Tu do', 'FREE', null, 30, '%(a1)s');
        update public.club set approved = true where id = '%(cp)s';
        update public.organization set data_consent_signed_at = now() where id = '%(O1)s';""")  # A5: truong da ky
    rc, out, err = _goi(pg, "a1", "TP", "OPEN", pre_su=fix)
    j, phase, _ = _json_va_phase(out)
    assert [e["code"] for e in j["errors"]] == ["tuyen_chon_thieu_thu_thach"] and phase == "PRECHECK"


def test_chuyen_precheck_suc_chua_free_theo_so_nhom(pg):  # noqa: F811
    fix = _sub("""
        insert into public.club (term_id, day_id, name, type, capacity, room_capacity, max_groups, created_by)
          values ('%(TP)s', '%(dP)s', 'Tu do', 'FREE', null, 1, 1, '%(a1)s');
        update public.club set approved = true, setup_answers = '{"diem_san":"6","loai_thu_thach":"VIDEO"}' where id = '%(cp)s';""")
    rc, out, err = _goi(pg, "a1", "TP", "OPEN", pre_su=fix)
    j, _, _ = _json_va_phase(out)
    thieu = next(e for e in j["errors"] if e["code"] == "ngay_thieu_suc_chua")
    assert thieu["params"]["suc_chua"] == 3     # FREE 1 phong x 1 nhom = 1, + CLB Tuyen chon 2


def test_chuyen_open_closed_can_5_ngay(pg):  # noqa: F811
    rc, out, err = _goi(pg, "a1", "TO", "CLOSED")                  # TO da mo 6 ngay
    assert _json_va_phase(out)[0]["ok"] is True and _json_va_phase(out)[1] == "CLOSED"
    rc, out, err = _goi(pg, "a2", "T2", "CLOSED")                  # T2 vua mo
    j, phase, _ = _json_va_phase(out)
    assert [e["code"] for e in j["errors"]] == ["cong_mo_chua_du_5_ngay"] and phase == "OPEN"
    assert j["errors"][0]["params"]["gio"] == 0


def test_chuyen_demand_review_48_gio_va_cac_buoc_khac(pg):  # noqa: F811
    j, phase, _ = _json_va_phase(_goi(pg, "a1", "TD", "ALLOCATED")[1])             # TD da o DEMAND_REVIEW 3 ngay
    assert j["ok"] is True and phase == "ALLOCATED"
    j, phase, _ = _json_va_phase(_goi(pg, "a1", "TD", "ALLOCATED", "update public.term set phase_changed_at = now() - interval '47 hours' "
                                      "where id = '%s';" % G["TD"])[1])
    assert [e["code"] for e in j["errors"]] == ["demand_review_chua_du_48_gio"] and j["errors"][0]["params"]["gio"] == 47
    assert phase == "DEMAND_REVIEW"
    j, phase, _ = _json_va_phase(_goi(pg, "a1", "TC", "DEMAND_REVIEW")[1])
    assert j["ok"] is True and phase == "DEMAND_REVIEW"


def test_chuyen_published_can_lan_xep_appeal_72_gio(pg):  # noqa: F811
    set_alloc = "update public.term set phase = 'ALLOCATED', phase_changed_at = now() where id = '%s';" % G["TS"]
    j, phase, _ = _json_va_phase(_goi(pg, "a1", "TS", "PUBLISHED", set_alloc)[1])
    assert [e["code"] for e in j["errors"]] == ["chua_co_lan_xep"] and phase == "ALLOCATED"
    j, phase, _ = _json_va_phase(_goi(pg, "a1", "TS", "PUBLISHED", set_alloc + "update public.term set allocation_done_at = now() "
                                      "where id = '%s';" % G["TS"])[1])
    assert j["ok"] is True and phase == "PUBLISHED"
    ap = "update public.term set phase = 'APPEAL', phase_changed_at = now() - interval '71 hours' where id = '%s';" % G["TS"]
    j, phase, _ = _json_va_phase(_goi(pg, "a1", "TS", "MONITORING", ap)[1])
    assert [e["code"] for e in j["errors"]] == ["khieu_nai_chua_du_3_ngay"] and j["errors"][0]["params"]["gio"] == 71
    ap = "update public.term set phase = 'APPEAL', phase_changed_at = now() - interval '72 hours' where id = '%s';" % G["TS"]
    j, phase, _ = _json_va_phase(_goi(pg, "a1", "TS", "MONITORING", ap)[1])
    assert j["ok"] is True and phase == "MONITORING"
    j, phase, _ = _json_va_phase(_goi(pg, "a1", "TS", "ARCHIVED", "update public.term set phase = 'MONITORING' where id = '%s';" % G["TS"])[1])
    assert j["ok"] is True and phase == "ARCHIVED"


def test_bang_chuyen_trung_voi_typescript(pg):  # noqa: F811
    """Bang chuyen cua SQL == bang cua web/src/lib/hoc_ky/giai_doan.ts (khong de hai ban lech)."""
    nguon = open(os.path.join(ROOT, "web", "src", "lib", "hoc_ky", "giai_doan.ts"), encoding="utf-8").read()
    phases = re.findall(r'"([A-Z_]+)"', re.search(r"GIAI_DOAN = \[(.*?)\] as const", nguon, re.S).group(1))
    cho_phep = {}
    for tu, ds in re.findall(r"^\s+([A-Z_]+): \[(.*?)\],?$", re.search(r"CHO_PHEP.*?= \{(.*?)\n\};", nguon, re.S).group(1), re.M):
        cho_phep[tu] = re.findall(r'"([A-Z_]+)"', ds)
    assert len(phases) == 10 and set(cho_phep) == set(phases)
    tx = "00000000-0000-0000-0000-0000000fffff"
    lines = ["begin;", "insert into public.term (id, org_id, name) values ('%s', '%s', 'TX');" % (tx, ORG1),
             "select set_config('request.jwt.claim.sub', '%s', true);" % U["a1"]]
    for tu in phases:
        for den in phases:
            lines.append("update public.term set phase = '%s', phase_changed_at = now() where id = '%s';" % (tu, tx))
            lines.append("select '%s>%s:' || coalesce(public.chuyen_giai_doan('%s', '%s') -> 'errors' -> 0 ->> 'code', 'ok');"
                         % (tu, den, tx, den))
    lines.append("rollback;")
    rc, out, err = pg.psql("\n".join(lines))
    assert rc == 0, err
    got = dict(x.split(":") for x in out.splitlines() if ">" in x)
    for tu in phases:
        for den in phases:
            hop_le_ts = den in cho_phep[tu]
            hop_le_sql = got["%s>%s" % (tu, den)] != "chuyen_khong_hop_le"
            assert hop_le_ts == hop_le_sql, "%s>%s: TS=%s SQL=%s" % (tu, den, hop_le_ts, got["%s>%s" % (tu, den)])


def test_ma_loi_guard_cua_sql_co_trong_typescript(pg):  # noqa: F811
    ts = open(os.path.join(ROOT, "web", "src", "lib", "hoc_ky", "giai_doan.ts"), encoding="utf-8").read()
    files = sorted(glob.glob(os.path.join(ROOT, "web", "neon", "migrations", "*_w3_*.sql")))
    # L4 co ma loi cua hoc sinh (luu_dang_ky), khong phai ma chuyen giai doan
    sql = "".join(open(f, encoding="utf-8").read() for f in files if "_w3_l4_" not in f)
    ma_sql = set(re.findall(r"'((?:chua_|ngay_|tuyen_chon_|cong_mo_|demand_review_|khieu_nai_|chuyen_khong_)[a-z_0-9]+)'", sql))
    assert ma_sql, "khong tim thay ma loi trong SQL"
    thieu = {m for m in ma_sql if '"%s"' % m not in ts and "'%s'" % m not in ts}
    assert not thieu, "ma loi cua SQL khong co trong giai_doan.ts: %s" % sorted(thieu)


# ------------------------------------------------------------------ nhat ky
def test_nhat_ky_ghi_thay_doi_clb_va_admin_truong_do_doc_duoc(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", "", _sub("update public.club set description = 'moi' where id = '%(L1)s'; "
                                          "insert into public.club_staff (club_id, user_id) values ('%(L2)s', '%(c1)s'); "
                                          "select 'club=' || count(*) from public.audit_log where entity = 'club' and action = 'update' "
                                          "and entity_id = '%(L1)s' and actor_id = '%(a1)s' and org_id = '%(O1)s'; "
                                          "select 'staff=' || count(*) from public.audit_log where entity = 'club_staff' and org_id = '%(O1)s' "
                                          "and actor_id = '%(a1)s';"))
    assert rc == 0, err
    assert "club=1" in out and out.endswith("staff=1")


def test_nhat_ky_khong_ghi_tu_luu_nhap(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", "", _sub("select count(*) from public.audit_log; update public.registration set status = 'draft' where id = '%(r1)s'; "
                                           "reset role; select count(*) from public.audit_log;"))
    assert rc == 0, err
    truoc_sau = out.splitlines()
    # s1 khong doc duoc audit_log (0); sau reset role dem that: so khong thay doi giua hai lan doc bang cung quyen
    rc, out2, err = pg.psql(_sub("begin; select count(*) from public.audit_log; set local role authenticated; "
                                 "select set_config('request.jwt.claim.sub', '%(s1)s', true); "
                                 "update public.registration set status = 'draft' where id = '%(r1)s'; reset role; "
                                 "select count(*) from public.audit_log; rollback;"))
    assert rc == 0, err
    a, b = out2.splitlines()[0], out2.splitlines()[-1]
    assert a == b and truoc_sau[0] == "0"


def test_admin_truong_khac_khong_doc_nhat_ky_w3(pg):  # noqa: F811
    rc, out, err = _as(pg, "a2", "", _sub("select count(*) from public.audit_log where entity in ('club', 'term', 'club_staff', 'session_day') "
                                          "and org_id = '%(O1)s';"))
    assert rc == 0, err
    assert out.endswith("0")


# ------------------------------------------------------------------ cac tinh huong dac biet
def test_hoan_doi_hang_trong_mot_giao_dich_duoc(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", "", _sub("update public.preference set rank = 2 where registration_id = '%(r1)s' and club_id = '%(L1)s'; "
                                          "update public.preference set rank = 1 where registration_id = '%(r1)s' and club_id = '%(F1)s'; "
                                          "set constraints all immediate; "
                                          "select string_agg(club_id::text || '=' || rank, ',' order by rank) from public.preference "
                                          "where registration_id = '%(r1)s';"))
    assert rc == 0, err
    assert out.endswith("%s=1,%s=2" % (G["F1"], G["L1"]))


def test_trung_hang_trong_cung_ngay_bi_chan(pg):  # noqa: F811
    rc, _, err = _as(pg, "s1", "", _sub("update public.preference set rank = 1 where registration_id = '%(r1)s' and club_id = '%(F1)s'; "
                                        "set constraints all immediate;"))
    assert rc != 0 and "unique" in err.lower()


def test_hoan_doi_huy_chuong_vang_bac_va_bao_ve_3_huy_chuong_moi_ngay(pg):  # noqa: F811
    pre = _sub("insert into public.preference (registration_id, term_id, day_id, club_id, rank) values "
               "('%(r1)s', '%(TO)s', '%(d1)s', '%(L2)s', 3), ('%(r1)s', '%(TO)s', '%(d1)s', '%(S1)s', 4);"
               "insert into public.medal (registration_id, term_id, day_id, club_id, medal) values "
               "('%(r1)s', '%(TO)s', '%(d1)s', '%(L2)s', 'SILVER'), ('%(r1)s', '%(TO)s', '%(d1)s', '%(S1)s', 'BRONZE');")
    # hoan doi 6 cach: dat lan luot GOLD/SILVER/BRONZE len (L1, L2, S1) theo moi hoan vi, qua cac UPDATE rieng le
    import itertools
    clubs = ["L1", "L2", "S1"]
    seen = set()
    for perm in itertools.permutations(["GOLD", "SILVER", "BRONZE"]):
        ups = "".join("update public.medal set medal = '%s', is_default = false where registration_id = '%s' and club_id = '%s';"
                      % (m, G["r1"], G[c]) for c, m in zip(clubs, perm))
        rc, out, err = _as(pg, "s1", pre, ups + "set constraints all immediate; select string_agg(club_id::text || '=' || medal, ',' order by club_id) "
                           "from public.medal where registration_id = '%s';" % G["r1"])
        assert rc == 0, err
        seen.add(out.splitlines()[-1])
    assert len(seen) == 6
    # hai vang cung ngay bi chan
    rc, _, err = _as(pg, "s1", pre, "update public.medal set medal = 'GOLD' where registration_id = '%s' and club_id = '%s'; "
                     "set constraints all immediate;" % (G["r1"], G["L2"]))
    assert rc != 0
    # tu choi them huy chuong thu tu (ba loai, ba CLB): CLB thu 4 khong co huy chuong thi chi co 3 hang
    rc, out, err = _as(pg, "s1", pre, "select count(*) from public.medal where registration_id = '%s';" % G["r1"])
    assert out.endswith("3")


@pytest.mark.parametrize("trang_thai", ["left", "invited", "pending"])
def test_hoc_sinh_khong_con_active_mat_quyen_ghi_va_doc(pg, trang_thai):  # noqa: F811
    pre = "update public.membership set status = '%s' where user_id = '%s' and role = 'student';" % (trang_thai, U["s1"])
    rc, out, err = _as(pg, "s1", pre, _sub(
        "select 'reg=' || count(*) from public.registration; "
        "update public.registration set status = 'draft' where id = '%(r1)s' returning 'ghi'; "))
    assert rc == 0, err
    assert "reg=0" in out and "ghi" not in out
    rc, out, err = _as(pg, "s1", pre, _sub("select 'term=' || count(*) from public.term; select 'club=' || count(*) from public.club;"))
    assert "term=0" in out and "club=0" in out


def test_staff_khong_con_active_mat_quyen_sua_clb(pg):  # noqa: F811
    pre = "update public.membership set status = 'left' where user_id = '%s' and role = 'club_staff';" % U["c1"]
    rc, out, err = _as(pg, "c1", pre, _sub("update public.club set description = 'x' where id = '%(L1)s' returning 'ghi'; "
                                           "select 'club=' || count(*) from public.club; select 'staff=' || count(*) from public.club_staff;"))
    assert rc == 0, err
    assert "ghi" not in out and "club=0" in out and "staff=5" in out        # dong club_staff cua chinh minh van hien (user_id = uid), CLB thi khong


def test_phu_huynh_mat_quyen_khi_con_roi_truong_w3(pg):  # noqa: F811
    pre = "update public.membership set status = 'left' where user_id = '%s' and role = 'student';" % U["s1"]
    rc, out, err = _as(pg, "p1", pre, "select 'reg=' || count(*) from public.registration; select 'pref=' || count(*) from public.preference; "
                       "select 'medal=' || count(*) from public.medal; select 'term=' || count(*) from public.term;")
    assert rc == 0, err
    assert "reg=0" in out and "pref=0" in out and "medal=0" in out and out.endswith("term=0")


def test_phu_huynh_chua_xac_minh_khong_doc_gi(pg):  # noqa: F811
    for t in ("registration", "preference", "medal", "term", "club"):
        assert not (pg.read("p2", t, "1") or set()), t


def test_staff_khong_doc_duoc_nguyen_vong_du_gan_va_co_so_dem(pg):  # noqa: F811
    for t in ("registration", "preference", "medal"):
        assert not (pg.read("c1", t, "1") or set()), t
    assert pg.read("c1", "club_demand", "club_id || ':' || chosen") >= {"L1:2"}


def test_hoc_sinh_khong_xoa_duoc_hoc_ky_khi_dang_ky_bang_cascade(pg):  # noqa: F811
    assert pg.changes("s1", "delete from public.term where id = '%s'" % G["TO"]) is False


def test_xoa_hoc_ky_setup_keo_theo_dong_con(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", "", _sub("delete from public.term where id = '%(TS)s'; "
                                          "select 'club=' || count(*) from public.club where term_id = '%(TS)s'; "
                                          "reset role; select 'day=' || count(*) from public.session_day where term_id = '%(TS)s'; "
                                          "select 'staff=' || count(*) from public.club_staff where club_id = '%(cs)s';"))
    assert rc == 0, err
    assert "club=0" in out and "day=0" in out and out.endswith("staff=0")


# ------------------------------------------------------------------ tung lop bao ve rieng le (phong thu theo chieu sau)
def test_authenticated_khong_co_quyen_cot_phase(pg):  # noqa: F811
    rc, out, _ = pg.psql("select string_agg(column_name, ',' order by column_name) from information_schema.column_privileges "
                         "where table_schema = 'public' and table_name = 'term' and grantee = 'authenticated' and privilege_type = 'UPDATE';")
    assert out == "closes_at,engine_config,name,opens_at"
    rc, out, _ = pg.psql("select count(*) from information_schema.column_privileges where table_schema = 'public' "
                         "and table_name = 'registration' and grantee = 'authenticated' and privilege_type in ('UPDATE', 'INSERT') "
                         "and column_name in ('version', 'submitted_at', 'updated_at', 'id');")
    assert out == "0"


def test_trigger_chan_doi_phase_ke_ca_khi_co_quyen_cot(pg):  # noqa: F811
    rc, _, err = _as(pg, "a1", "grant update (phase) on public.term to authenticated;",
                     _sub("update public.term set phase = 'PRECHECK' where id = '%(TS)s';"))
    assert rc != 0 and "chuyen_giai_doan" in err


def test_loai_clb_khoa_tu_OPEN_bao_loi_dung_ly_do(pg):  # noqa: F811
    rc, _, err = _as(pg, "a1", "", _sub("update public.club set type = 'SELECTIVE' where id = '%(L1)s';"))
    assert rc != 0 and "type is locked" in err


def test_chuyen_open_closed_ranh_gioi_120_gio(pg):  # noqa: F811
    for gio, ok in ((119, False), (120, True)):
        pre = "update public.term set phase_changed_at = now() - interval '%d hours' where id = '%s';" % (gio, G["TO"])
        j, phase, _ = _json_va_phase(_goi(pg, "a1", "TO", "CLOSED", pre)[1])
        assert j["ok"] is ok and phase == ("CLOSED" if ok else "OPEN"), gio



# ------------------------------------------------------------------ L3: kiem_tra_chuyen (chay thu), sao_chep_hoc_ky, khoa han dang ky
def _kt(pg, actor, term, to, pre_su=""):  # noqa: F811
    import json
    rc, out, err = _as(pg, actor, pre_su, "select public.kiem_tra_chuyen('%s', '%s')::text;" % (G[term], to) +
                       "reset role; select phase from public.term where id = '%s';" % G[term] +
                       "select count(*) from public.audit_log where entity_id = '%s' and action = 'chuyen_giai_doan';" % G[term])
    assert rc == 0, err
    lines = out.splitlines()
    return json.loads(lines[-3]), lines[-2], int(lines[-1])


def test_kiem_tra_chuyen_khong_doi_gi_va_cho_cung_ket_qua_voi_chuyen(pg):  # noqa: F811
    j, phase, n = _kt(pg, "a1", "TP", "OPEN")
    assert j["ok"] is False and {e["code"] for e in j["errors"]} >= {"ngay_thieu_clb_tu_do", "tuyen_chon_chua_duyet"}
    assert phase == "PRECHECK" and n == 0
    rc, out, err = _goi(pg, "a1", "TP", "OPEN")
    assert _json_va_phase(out)[0]["errors"] == j["errors"]            # cung loi, cung thu tu
    j, phase, n = _kt(pg, "a1", "TS", "PRECHECK")                     # hop le: van KHONG doi pha, khong ghi nhat ky
    assert j["ok"] is True and phase == "SETUP" and n == 0


@pytest.mark.parametrize("actor", ["s1", "c1", "a2", "x1", "p1", "o1"])
def test_kiem_tra_chuyen_chi_admin(pg, actor):  # noqa: F811
    j, _, _ = _kt(pg, actor, "TS", "PRECHECK")
    assert [e["code"] for e in j["errors"]] == ["khong_du_quyen"]


def _copy(pg, actor, src, ten, tail=""):  # noqa: F811
    import json
    rc, out, err = _as(pg, actor, "", "select public.sao_chep_hoc_ky('%s', '%s')::text;" % (G[src], ten) + tail)
    assert rc == 0, err
    lines = out.splitlines()
    return json.loads(lines[0]), lines[1:]


def test_sao_chep_chi_copy_cau_truc_khong_copy_du_lieu_hoc_sinh(pg):  # noqa: F811
    tail = ("reset role; select 'reg=' || (select count(*) from public.registration) || ' pref=' || (select count(*) from public.preference) "
            "|| ' med=' || (select count(*) from public.medal);"
            "select 'rm=' || (select count(*) from public.reserve_member m join public.reserve_group g on g.id = m.group_id "
            "where g.name = 'Ban dieu hanh' and g.term_id <> '%s');" % G["TO"] +
            "select 'cp=' || copied_from::text || ' ph=' || phase || ' al=' || (allocation_done_at is null)::text || ' op=' || (opens_at is null)::text "
            "from public.term where name = 'Ky sau';"
            "select 'ap=' || string_agg(c.name || ':' || c.approved, ',' order by c.name) from public.club c join public.term t on t.id = c.term_id "
            "where t.name = 'Ky sau';"
            "select 'by=' || count(*) from public.club c join public.term t on t.id = c.term_id where t.name = 'Ky sau' and c.created_by = '%s';" % U["a1"] +
            "select 'au=' || count(*) from public.audit_log where action = 'sao_chep_hoc_ky' and actor_id = '%s';" % U["a1"])
    j, rest = _copy(pg, "a1", "TO", "Ky sau", tail)
    assert j["ok"] is True, j
    assert j["data"] == {"term_id": j["data"]["term_id"], "days": 2, "clubs": 6, "staff": 2, "reserve_groups": 1}
    got = "\n".join(rest)
    assert "reg=5 pref=6 med=2" in got                        # 5 phieu, 6 nguyen vong, 2 huy chuong: khong them dong nao
    assert "rm=0" in got                                       # nhom du tru chi mang TEN, khong mang thanh vien
    assert "cp=%s ph=SETUP al=true op=true" % G["TO"] in got
    assert "F1:true,F2:true,L1:true,L2:true,S1:false,SU:false" in got     # Tuyen chon phai duyet lai
    assert "by=6" in got and "au=1" in got


@pytest.mark.parametrize("actor", ["s1", "c1", "a2", "x1", "p1", "o1", "n1"])
def test_sao_chep_chi_admin_cua_truong(pg, actor):  # noqa: F811
    j, _ = _copy(pg, actor, "TO", "Ky x")
    assert j["ok"] is False and [e["code"] for e in j["errors"]] == ["khong_du_quyen"]


def test_sao_chep_hoc_ky_truong_khac_bi_tu_choi(pg):  # noqa: F811
    j, _ = _copy(pg, "a1", "T2", "Ky x")
    assert [e["code"] for e in j["errors"]] == ["khong_du_quyen"]


def test_sao_chep_ten_sai_hoac_trung(pg):  # noqa: F811
    assert _copy(pg, "a1", "TO", "   ")[0]["errors"][0]["code"] == "ten_hoc_ky_sai"
    assert _copy(pg, "a1", "TO", "Open")[0]["errors"][0]["code"] == "ten_hoc_ky_da_co"


def test_sao_chep_giu_staff_chi_khi_van_la_club_staff_active(pg):  # noqa: F811
    pre = "update public.membership set status = 'left' where user_id = '%s' and role = 'club_staff';" % U["c1"]
    import json
    rc, out, err = _as(pg, "a1", pre, "select public.sao_chep_hoc_ky('%s', 'Ky y')::text;" % G["TO"])
    assert rc == 0, err
    assert json.loads(out.splitlines()[-1])["data"]["staff"] == 0


def test_han_dang_ky_khoa_tu_CLOSED(pg):  # noqa: F811
    ok_open = pg.changes("a1", _up("term", "closes_at = now() + interval '30 days'", "TO"))
    assert ok_open is True                                     # OPEN: gia han duoc
    assert pg.changes("a1", _up("term", "closes_at = now() + interval '30 days'", "TC")) is False
    assert pg.changes("a1", _up("term", "opens_at = now() - interval '30 days'", "TD")) is False
    assert pg.changes("a1", _up("term", "name = 'Doi ten khi dong'", "TC")) is True
