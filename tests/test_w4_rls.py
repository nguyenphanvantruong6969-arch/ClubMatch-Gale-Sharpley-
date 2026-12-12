# -*- coding: utf-8 -*-
"""W4 L1: ma tran RLS + do gio phia may chu cho web/supabase/migrations/*_w4_thu_thach.sql
(challenge, question, question_key, attempt, answer, score, grader_assignment; bat_dau_thu_thach, lay_de_thi, luu_cau,
nop_bai, soan_cau_hoi).

Dung lai ha tang Postgres tam cua tests/test_w2_rls.py va fixture W3 (tests/test_w3_rls.py). Moi lan thu nam trong
BEGIN ... ROLLBACK. Khong co Postgres thi skip.

Hai kieu chay:
  * pg.as_actor(...)  : doi vai Postgres that (authenticated/anon) -> kiem RLS va quyen EXECUTE.
  * beh(...)          : giu quyen chu so huu, chi dat auth.uid() -> kiem hanh vi cua ham SECURITY DEFINER, cho phep
                        "quay dong ho" bang UPDATE truc tiep (chi superuser lam duoc) trong cung giao dich.

Vai: xem test_w3_rls.py. Them: c1 duoc gan CLB S1 (Tuyen chon, da duyet); s1, s2, s4 co CLB S1 trong nguyen vong
(s4: phieu nhap); s5 chua dang ky; CLB SX (Tuyen chon) c1 KHONG duoc gan.
"""
import json

import pytest
from test_w2_rls import ORG1, ORG2, REV, U, pg  # noqa: F401
from test_w3_rls import G, S4, S5, du_lieu_w3  # noqa: F401  (fixture autouse W3 dung chung)

W = {n: "00000000-0000-0000-0000-00000000b4%02x" % i for i, n in enumerate(["CH1", "CHSU", "CHP", "SX", "CHM"], 1)}
REV.update({v: k for k, v in W.items()})

FIXTURE = """
insert into public.club (id, term_id, day_id, name, type, capacity, approved, setup_answers, created_by) values
  ('%(SX)s', '%(TO)s', '%(d1)s', 'SX', 'SELECTIVE', 2, true, '{}', '%(a1)s');
insert into public.club_staff (club_id, user_id) values ('%(S1)s', '%(c1)s');
insert into public.preference (registration_id, term_id, day_id, club_id, rank) values
  ('%(r1)s', '%(TO)s', '%(d1)s', '%(S1)s', 3), ('%(r2)s', '%(TO)s', '%(d1)s', '%(S1)s', 3),
  ('%(r4)s', '%(TO)s', '%(d1)s', '%(S1)s', 1);
insert into public.challenge (id, club_id, kind, title, duration_sec, per_question_sec, pass_mark, opens_at, closes_at, mix) values
  ('%(CH1)s', '%(S1)s', 'QUIZ', 'Thu thach S1', 600, 60, 5, now() - interval '1 hour', now() + interval '1 day',
   '{"easy": 2, "medium": 2, "hard": 1}'),
  ('%(CHSU)s', '%(SU)s', 'QUIZ', 'Thu thach SU', 600, 60, 5, now() - interval '1 hour', now() + interval '1 day', '{"easy": 1}'),
  ('%(CHP)s', '%(cp)s', 'QUIZ', 'Thu thach cp', 600, 60, 5, now() + interval '1 day', now() + interval '2 days', '{"easy": 1}');
do $$
declare q uuid; i int; ch uuid := '%(CH1)s';
begin
  for i in 1..4 loop
    insert into public.question (challenge_id, kind, body, difficulty) values
      (ch, 'mcq', jsonb_build_object('stem', 'easy ' || i, 'options', jsonb_build_array('a', 'b', 'c', 'd')), 'easy') returning id into q;
    insert into public.question_key values (q, jsonb_build_object('choice', i - 1));
  end loop;
  for i in 1..3 loop
    insert into public.question (challenge_id, kind, body, difficulty) values
      (ch, 'mcq', jsonb_build_object('stem', 'medium ' || i, 'options', jsonb_build_array('a', 'b', 'c')), 'medium') returning id into q;
    insert into public.question_key values (q, jsonb_build_object('choice', 2));
  end loop;
  insert into public.question (challenge_id, kind, body, difficulty) values
    (ch, 'numeric', jsonb_build_object('stem', 'medium num'), 'medium') returning id into q;
  insert into public.question_key values (q, '{"value": 42, "tolerance": 0.5}');
  for i in 1..2 loop       -- hai bien the cua cung mot y: mot bo khong duoc chua ca hai
    insert into public.question (challenge_id, kind, body, difficulty, bank_group) values
      (ch, 'mcq', jsonb_build_object('stem', 'hard H1 ' || i, 'options', jsonb_build_array('a', 'b')), 'hard', 'H1') returning id into q;
    insert into public.question_key values (q, '{"choice": 1}');
  end loop;
  insert into public.question (challenge_id, kind, body, difficulty) values
    (ch, 'numeric', jsonb_build_object('stem', 'hard num'), 'hard') returning id into q;
  insert into public.question_key values (q, '{"value": 7, "tolerance": 0}');
end $$;
"""

W4_TABLES = ["challenge", "question", "question_key", "attempt", "answer", "score", "grader_assignment"]


@pytest.fixture(scope="module", autouse=True)
def du_lieu_w4(pg, du_lieu_w3):  # noqa: F811
    d = dict(du_lieu_w3)
    d.update(W)
    rc, _, err = pg.psql(FIXTURE % d)
    assert rc == 0, "fixture W4: " + err
    return d


def _sub(s, **kw):
    d = dict(U)
    d.update(G)
    d.update(W)
    d.update(O1=ORG1, O2=ORG2)
    d.update(kw)
    return s % d


def beh(pg, actor, body):  # noqa: F811
    """Chay `body` voi auth.uid() = actor, quyen chu so huu, trong giao dich bi huy. Tra (rc, dong dau ra, loi)."""
    pre = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;" % U[actor]
    rc, out, err = pg.psql("begin; %s %s rollback;" % (pre, _sub(body)))
    return rc, out.splitlines(), err


def start(ch="CH1"):
    return "select (public.bat_dau_thu_thach('%%(%s)s')->'data'->>'attempt_id') as aid \\gset\n" % ch


def js(line):
    return json.loads(line)


def code(r):
    return (r.get("errors") or [{}])[0].get("code")


# ------------------------------------------------------------------ cau truc
def test_moi_bang_w4_bat_rls(pg):  # noqa: F811
    rc, out, _ = pg.psql("select string_agg(relname, ' ') from pg_class c where c.relnamespace = 'public'::regnamespace "
                         "and c.relkind = 'r' and relname in (%s) and not c.relrowsecurity;"
                         % ", ".join("'%s'" % t for t in W4_TABLES))
    assert rc == 0 and out == ""
    rc, out, _ = pg.psql("select count(*) from pg_class where relnamespace = 'public'::regnamespace and relname in (%s);"
                         % ", ".join("'%s'" % t for t in W4_TABLES))
    assert out == str(len(W4_TABLES))


def test_question_key_khong_policy_khong_quyen(pg):  # noqa: F811
    rc, out, _ = pg.psql("select count(*) from pg_policies where schemaname = 'public' and tablename = 'question_key';")
    assert out == "0"
    for role in ("anon", "authenticated", "public"):
        for priv in ("select", "insert", "update", "delete", "references", "truncate"):
            rc, out, _ = pg.psql("select has_table_privilege('%s', 'public.question_key', '%s');" % (role, priv))
            assert out == "f", (role, priv)
    rc, out, _ = pg.psql("select count(*) from information_schema.column_privileges where table_name = 'question_key' "
                         "and grantee in ('anon', 'authenticated', 'PUBLIC');")
    assert out == "0"


def test_khong_view_nao_cua_w4_lo_khoa(pg):  # noqa: F811
    rc, out, _ = pg.psql("select count(*) from pg_views where schemaname = 'public' and definition ilike '%question_key%';")
    assert out == "0"


def test_ham_authenticated_goi_duoc_khong_doc_dap_an(pg):  # noqa: F811
    """Ham ma authenticated co EXECUTE khong duoc SELECT tu question_key (chi soan_cau_hoi ghi vao do)."""
    rc, out, _ = pg.psql(
        "select string_agg(proname, ' ' order by proname) from pg_proc p where p.pronamespace = 'public'::regnamespace "
        "and has_function_privilege('authenticated', p.oid, 'execute') and p.prosrc ~* 'question_key';")
    assert out == "soan_cau_hoi"
    rc, out, _ = pg.psql(
        "select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'soan_cau_hoi' "
        "and p.prosrc ~* '(from|join)\\s+public\\.question_key';")
    assert out == "0"


@pytest.mark.parametrize("table", W4_TABLES)
def test_anon_khong_doc_khong_ghi_w4(pg, table):  # noqa: F811
    rc, out, _ = pg.as_actor("anon", "select count(*) from public.%s;" % table)
    assert rc != 0 or out == "0"
    rc, _, _ = pg.as_actor("anon", "insert into public.%s select * from public.%s limit 0;" % (table, table))
    assert rc != 0


@pytest.mark.parametrize("fn", ["bat_dau_thu_thach('%(CH1)s')", "lay_de_thi('%(CH1)s')", "nop_bai('%(CH1)s')",
                                "luu_cau('%(CH1)s', '%(CH1)s', '{}')", "soan_cau_hoi('%(CH1)s', '{}', '{}')"])
def test_anon_khong_goi_ham_w4(pg, fn):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", _sub("select public.%s;" % fn))
    assert rc != 0


@pytest.mark.parametrize("fn", ["w4_de_thi('%(CH1)s')", "nguong_nhanh_ms('%(CH1)s')", "w4_loi('x')",
                                "audit_w4_change()", "guard_challenge()"])
def test_authenticated_khong_goi_ham_noi_bo(pg, fn):  # noqa: F811
    rc, _, _ = pg.as_actor("s1", _sub("select public.%s;" % fn))
    assert rc != 0


# ------------------------------------------------------------------ doc (RLS)
ACTORS = ["anon", "a1", "a2", "s1", "s2", "s3", "s4", "s5", "p1", "c1", "x1", "o1", "z1"]
SEL_CHALLENGES = {  # ai thay challenge nao
    "a1": {"CH1", "CHSU", "CHP"}, "c1": {"CH1", "CHSU", "CHP"}, "z1": {"CH1", "CHSU", "CHP"},
    "s1": {"CH1"}, "s2": {"CH1"}, "s4": {"CH1"},
}


@pytest.mark.parametrize("actor", ACTORS)
def test_doc_challenge(pg, actor):  # noqa: F811
    got = pg.read(actor, "challenge", "id") or set()
    assert got == SEL_CHALLENGES.get(actor, set()), (actor, got)


@pytest.mark.parametrize("actor", ACTORS)
def test_doc_question_truoc_khi_lam(pg, actor):  # noqa: F811
    """HS chua bat dau thi khong thay cau nao; quan ly thay cau (khong co dap an) cua CLB minh."""
    rc, out, _ = pg.as_actor(actor, "select count(*) from public.question;")
    n = int(out) if rc == 0 and out else 0
    assert n == (11 if actor in ("a1", "c1", "z1") else 0), (actor, n)


@pytest.mark.parametrize("actor", ["a1", "c1", "s1", "z1"])
def test_khong_ai_doc_question_key(pg, actor):  # noqa: F811
    rc, out, _ = pg.as_actor(actor, "select count(*) from public.question_key;")
    assert rc != 0
    rc, out, _ = pg.as_actor(actor, "select answer_key from public.question_key limit 1;")
    assert rc != 0
    rc, out, _ = pg.as_actor(actor, "select * from public.question limit 1;")
    assert "answer_key" not in out


def test_service_role_doc_duoc_dap_an(pg):  # noqa: F811
    rc, out, _ = pg.as_actor("service_role", "select count(*) from public.question_key;")
    assert rc == 0 and out == "11"


# ------------------------------------------------------------------ bat dau
def test_hoc_sinh_bat_dau_nhan_de_khong_dap_an(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", "select public.bat_dau_thu_thach('%(CH1)s')::text;")
    assert rc == 0, err
    r = js(out[-1])
    assert r["ok"] is True and r["data"]["resumed"] is False
    d = r["data"]
    assert len(d["questions"]) == 5 and d["kind"] == "QUIZ" and d["per_question_sec"] == 60
    assert d["current_question_id"] == d["questions"][0]["id"]
    txt = out[-1]
    for banned in ("answer_key", "tolerance", '"difficulty"', "bank_group", '"choice"'):
        assert banned not in txt, banned
    for q in d["questions"]:
        assert set(q) == {"id", "kind", "points", "body", "response", "timed_out", "answered"}
        if q["kind"] == "mcq":
            assert sorted(o["id"] for o in q["body"]["options"]) == list(range(len(q["body"]["options"])))
        assert q["answered"] is False


def test_deadline_do_may_chu(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + "select extract(epoch from deadline_at - started_at)::int, "
                       "(abs(extract(epoch from now() - started_at)) < 5) from public.attempt where id = :'aid';")
    assert rc == 0, err
    assert out[-1] == "600|t"


def test_bat_dau_hai_lan_tra_lai_cung_luot(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + "select public.bat_dau_thu_thach('%(CH1)s')->'data'->>'attempt_id' = :'aid', "
                       "public.bat_dau_thu_thach('%(CH1)s')->'data'->>'resumed', "
                       "(select count(*) from public.attempt) from (select 1) x;")
    assert rc == 0, err
    assert out[-1] == "t|true|1"


@pytest.mark.parametrize("actor,expected", [
    ("s5", "khong_du_quyen"),     # chua dang ky, khong liet ke CLB
    ("s3", "khong_du_quyen"),     # hoc sinh truong khac
    ("p1", "khong_du_quyen"),     # phu huynh
    ("c1", "khong_du_quyen"),     # giao vien
    ("a1", "khong_du_quyen"),     # admin khong lam bai
    ("o1", "khong_du_quyen"),
])
def test_khong_phai_hoc_sinh_da_liet_ke_khong_bat_dau_duoc(pg, actor, expected):  # noqa: F811
    rc, out, err = beh(pg, actor, "select public.bat_dau_thu_thach('%(CH1)s')::text;")
    assert rc == 0, err
    assert code(js(out[-1])) == expected
    rc, out, _ = beh(pg, actor, "select count(*) from public.attempt;")
    assert out[-1] == "0"


def test_clb_khong_co_trong_danh_sach_hoac_chua_duyet(pg):  # noqa: F811
    # s1 khong liet ke SU (chua duyet) ; s1 khong liet ke SX
    for ch in ("CHSU",):
        rc, out, err = beh(pg, "s1", "select public.bat_dau_thu_thach('%%(%s)s')::text;" % ch)
        assert code(js(out[-1])) == "khong_du_quyen"
    rc, out, err = beh(pg, "s1", "select public.bat_dau_thu_thach(gen_random_uuid())::text;")
    assert code(js(out[-1])) == "khong_co_thu_thach"
    # liet ke nhung CLB chua duyet -> khong lam duoc
    rc, out, err = beh(pg, "s1", "update public.club set approved = false where id = '%(S1)s'; "
                       "select public.bat_dau_thu_thach('%(CH1)s')::text;")
    assert code(js(out[-1])) == "khong_du_quyen"


def test_hoc_sinh_phieu_nhap_van_lam_duoc(pg):  # noqa: F811
    rc, out, err = beh(pg, "s4", "select public.bat_dau_thu_thach('%(CH1)s')->>'ok';")
    assert out[-1] == "true"


def test_ngoai_cua_so_thoi_gian(pg):  # noqa: F811
    for upd in ("opens_at = now() + interval '1 minute', closes_at = now() + interval '1 day'",
                "opens_at = now() - interval '2 days', closes_at = now() - interval '1 minute'"):
        rc, out, err = beh(pg, "s1", "update public.challenge set %s where id = '%%(CH1)s'; "
                           "select public.bat_dau_thu_thach('%%(CH1)s')::text;" % upd)
        assert rc == 0, err
        assert code(js(out[-1])) == "ngoai_thoi_gian"
        rc, out, _ = beh(pg, "s1", "update public.challenge set %s where id = '%%(CH1)s'; select count(*) from public.attempt;" % upd)
        assert out[-1] == "0"


@pytest.mark.parametrize("phase", ["CLOSED", "DEMAND_REVIEW", "ALLOCATED"])
def test_khong_bat_dau_ngoai_giai_doan_open(pg, phase):  # noqa: F811
    rc, out, err = beh(pg, "s1", "update public.term set phase = '%s' where id = '%%(TO)s'; "
                       "select public.bat_dau_thu_thach('%%(CH1)s')::text;" % phase)
    assert rc == 0, err
    assert code(js(out[-1])) == "chua_mo_thu_thach"


def test_ngan_hang_khong_du_cau(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", "update public.challenge set mix = '{\"hard\": 3}' where id = '%(CH1)s'; "
                       "select public.bat_dau_thu_thach('%(CH1)s')::text;")
    r = js(out[-1])
    assert code(r) == "ngan_hang_thieu" and r["errors"][0]["params"]["do_kho"] == "hard"
    rc, out, _ = beh(pg, "s1", "update public.challenge set mix = '{\"hard\": 3}' where id = '%(CH1)s'; "
                     "select public.bat_dau_thu_thach('%(CH1)s'); select count(*) from public.attempt;")
    assert out[-1] == "0"


def test_rut_50_lan_dung_co_cau_do_kho(pg):  # noqa: F811
    script = """
do $$
declare i int; qs uuid[]; e int; m int; h int; sets text[] := '{}'; mid uuid; res jsonb; bg int;
begin
  select id into mid from public.membership where user_id = '%(s1)s' and role = 'student';
  for i in 1..50 loop
    delete from public.attempt where membership_id = mid;
    res := public.bat_dau_thu_thach('%(CH1)s');
    if not (res ->> 'ok')::boolean then raise exception 'rut %%: %%', i, res; end if;
    select question_order into qs from public.attempt where membership_id = mid;
    select count(*) filter (where difficulty = 'easy'), count(*) filter (where difficulty = 'medium'),
           count(*) filter (where difficulty = 'hard'), count(*) filter (where bank_group = 'H1')
      into e, m, h, bg from public.question where id = any (qs);
    if (e, m, h) <> (2, 2, 1) or bg > 1 or cardinality(qs) <> 5 then
      raise exception 'co cau sai o lan %%: %% %% %% bg %%', i, e, m, h, bg;
    end if;
    sets := sets || array_to_string(qs, ',');
  end loop;
  if (select count(distinct s) from unnest(sets) s) < 5 then raise exception 'bo cau gan nhu khong doi'; end if;
  if (select count(distinct split_part(s, ',', 1)) from unnest(sets) s) < 3 then raise exception 'thu tu khong xao'; end if;
end $$;
select 'ok';
"""
    rc, out, err = beh(pg, "s1", script)
    assert rc == 0 and out[-1] == "ok", err


def test_xao_dap_an_moi_hoc_sinh(pg):  # noqa: F811
    script = """
do $$
declare i int; mid uuid; seen text[] := '{}'; o jsonb;
begin
  select id into mid from public.membership where user_id = '%(s1)s' and role = 'student';
  for i in 1..30 loop
    delete from public.attempt where membership_id = mid;
    perform public.bat_dau_thu_thach('%(CH1)s');
    select option_order into o from public.attempt where membership_id = mid;
    seen := seen || o::text;
  end loop;
  if (select count(distinct s) from unnest(seen) s) < 5 then raise exception 'dap an khong xao'; end if;
end $$;
select 'ok';
"""
    rc, out, err = beh(pg, "s1", script)
    assert rc == 0 and out[-1] == "ok", err


# ------------------------------------------------------------------ doc cau khi dang lam
def test_hs_chi_thay_cau_cua_luot_dang_lam(pg):  # noqa: F811
    rc, out, err = pg.as_actor("s1", _sub("select public.bat_dau_thu_thach('%(CH1)s'); "
                                          "select 'N=' || count(*) from public.question; "
                                          "select 'A=' || count(*) from public.attempt; select 'K=' || count(*) from public.answer;"))
    assert rc == 0, err
    assert out.splitlines()[-3:] == ["N=5", "A=1", "K=0"], out


def test_hs_khac_khong_thay_luot_hay_cau(pg):  # noqa: F811
    # s1 bat dau (superuser), roi s2 va s3, p1 doc bang RLS: khong thay gi
    for actor in ("s2", "s3", "p1", "s5", "a2", "o1"):
        rc, out, err = pg.psql(_sub(
            "begin; do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$; "
            "select public.bat_dau_thu_thach('%(CH1)s'); set local role authenticated; "
            "do $$ begin perform set_config('request.jwt.claim.sub', '" + U[actor] + "', true); end $$; "
            "select 'N=' || (select count(*) from public.attempt) || ',' || (select count(*) from public.question) "
            "|| ',' || (select count(*) from public.answer); rollback;"))
        assert rc == 0, err
        assert out.splitlines()[-1] == "N=0,0,0", (actor, out)


def test_quan_ly_thay_luot_lam_cua_clb(pg):  # noqa: F811
    for actor, n in (("a1", "1"), ("c1", "1"), ("a2", "0"), ("p1", "0")):
        rc, out, err = pg.psql(_sub(
            "begin; do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$; "
            "select public.bat_dau_thu_thach('%(CH1)s'); set local role authenticated; "
            "do $$ begin perform set_config('request.jwt.claim.sub', '" + U[actor] + "', true); end $$; "
            "select count(*) from public.attempt; rollback;"))
        assert out.splitlines()[-1] == n, (actor, out)


def test_cau_het_hieu_luc_sau_deadline_hoac_nop(pg):  # noqa: F811
    base = ("select public.bat_dau_thu_thach('%(CH1)s'); ")
    rc, out, err = pg.as_actor("s1", _sub(base + "select 'N=' || count(*) from public.question; "
                                          "reset role; update public.attempt set deadline_at = clock_timestamp() - interval '1 second'; "
                                          "set local role authenticated; select 'M=' || count(*) from public.question;"))
    assert out.splitlines()[-2:] == ["N=5", "M=0"], out
    rc, out, err = pg.as_actor("s1", _sub(base + "select public.nop_bai((select id from public.attempt)); "
                                          "select 'M=' || count(*) from public.question;"))
    assert out.splitlines()[-1] == "M=0", out


# ------------------------------------------------------------------ luu cau
ANSWER_ALL = """
select set_config('w4.aid', :'aid', true);
do $$
declare a uuid := current_setting('w4.aid')::uuid; q uuid; qs uuid[]; k text; r jsonb;
begin
  select question_order into qs from public.attempt where id = a;
  foreach q in array qs loop
    -- dua dong ho cau ve %(ago)s truoc (chi superuser lam duoc), roi tra loi dung dang
    update public.attempt set per_question_started_at = per_question_started_at
       || jsonb_build_object(q::text, clock_timestamp() - interval '%(ago)s') where id = a;
    select kind into k from public.question where id = q;
    r := public.luu_cau(a, q, case k when 'mcq' then '{"choice": 0}'::jsonb else '{"value": 42}'::jsonb end);
    if not (r ->> 'ok')::boolean then raise exception 'luu_cau: %%', r; end if;
  end loop;
end $$;
"""


def answer_all(ago="20 seconds"):
    return ANSWER_ALL.replace("%(ago)s", ago)


def test_luu_cau_dung_thu_tu_va_chong_trung(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select qs[1] as q1, qs[2] as q2 from (select question_order qs from public.attempt where id = :'aid') x \\gset
select public.luu_cau(:'aid', :'q2', '{"choice": 0, "value": 1}')::text;
select (select count(*) from public.answer), (public.lay_de_thi(:'aid')->'data'->>'current_question_id') = :'q1';
""")
    assert rc == 0, err
    assert code(js(out[-2])) == "sai_thu_tu"            # bo qua cau 1, tra loi cau 2
    assert out[-1] == "0|t"


def test_luu_cau_mot_cau_tra_loi_hop_le(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset
select kind as k1 from public.question where id = :'q1' \\gset
select public.luu_cau(:'aid', :'q1', case :'k1' when 'mcq' then '{"choice": 1}'::jsonb else '{"value": 3}'::jsonb end)::text;
select public.luu_cau(:'aid', :'q1', '{"choice": 1}')::text;
select response::text, timed_out, elapsed_ms < 5000 from public.answer where attempt_id = :'aid';
""")
    assert rc == 0, err
    r = js(out[-3])
    assert r["ok"] is True and r["data"]["answered"] == 1 and r["data"]["total"] == 5 and r["data"]["timed_out"] is False
    assert code(js(out[-2])) == "da_tra_loi"
    assert out[-1] in ('{"choice": 1}|f|t', '{"value": 3}|f|t')


@pytest.mark.parametrize("resp", ['{"choice": 9}', '{"choice": -1}', '{"choice": "0"}', '{"choice": 1.5}', '"abc"', '{}', 'null',
                                  '{"value": 3}'])
def test_mcq_tra_loi_sai_dang(pg, resp):  # noqa: F811
    # chi ap dung khi cau dau la mcq: ep bang cach dat cau dau la mot cau mcq cu the
    rc, out, err = beh(pg, "s1", start() + """
select id as qm from public.question where challenge_id = '%(CH1)s' and kind = 'mcq' and difficulty = 'easy' limit 1 \\gset
update public.attempt set question_order = array[:'qm'::uuid] where id = :'aid';
select public.luu_cau(:'aid', :'qm', '""" + resp + """')::text;
select count(*) from public.answer;
""")
    assert rc == 0, err
    assert code(js(out[-2])) == "dap_an_khong_hop_le" and out[-1] == "0"


@pytest.mark.parametrize("resp", ['{"value": "x"}', '{"choice": 0}', '{}', '[]'])
def test_numeric_tra_loi_sai_dang(pg, resp):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select id as qn from public.question where challenge_id = '%(CH1)s' and kind = 'numeric' limit 1 \\gset
update public.attempt set question_order = array[:'qn'::uuid] where id = :'aid';
select public.luu_cau(:'aid', :'qn', '""" + resp + """')::text;
""")
    assert code(js(out[-1])) == "dap_an_khong_hop_le"


def test_luu_cau_sau_deadline_bi_tu_choi(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
update public.attempt set deadline_at = clock_timestamp() - interval '1 second' where id = :'aid';
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset
select public.luu_cau(:'aid', :'q1', '{"choice": 0}')::text;
select count(*) from public.answer;
""")
    assert code(js(out[-2])) == "het_gio" and out[-1] == "0"


def test_gioi_han_moi_cau_thi_hanh_o_sql(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset
update public.attempt set per_question_started_at = jsonb_build_object(:'q1', clock_timestamp() - interval '61 seconds') where id = :'aid';
select public.luu_cau(:'aid', :'q1', '{"choice": 0, "value": 1}')::text;
select response is null, timed_out from public.answer where attempt_id = :'aid';
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') <> :'q1';
""")
    assert rc == 0, err
    r = js(out[-3])
    assert code(r) == "het_gio_cau" and r["data"]["timed_out"] is True and r["data"]["answered"] == 1
    assert out[-2] == "t|t" and out[-1] == "t"


def test_dung_gioi_han_cau_van_nhan(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset
update public.attempt set per_question_started_at = jsonb_build_object(:'q1', clock_timestamp() - interval '59 seconds') where id = :'aid';
select kind as k from public.question where id = :'q1' \\gset
select public.luu_cau(:'aid', :'q1', case :'k' when 'mcq' then '{"choice": 0}'::jsonb else '{"value": 1}'::jsonb end)->>'ok';
""")
    assert out[-1] == "true"


def test_hoc_sinh_khac_khong_luu_cau_cua_ban(pg):  # noqa: F811
    script = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$; " + start()
              + "select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset\n"
              "do $$ begin perform set_config('request.jwt.claim.sub', '%(s2)s', true); end $$;\n"
              "select public.luu_cau(:'aid', :'q1', '{\"choice\": 0}')::text;\n"
              "select public.nop_bai(:'aid')::text;\n select public.lay_de_thi(:'aid')::text;\n")
    rc, out, err = pg.psql("begin; " + _sub(script) + " rollback;")
    assert rc == 0, err
    lines = out.splitlines()
    assert [code(js(x)) for x in lines[-3:]] == ["khong_du_quyen"] * 3


def test_luu_cau_khong_tu_bang_cua_nguoi_khac_hoac_cau_ngoai_bo(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select id as qx from public.question where challenge_id = '%(CH1)s'
  and id <> all ((select question_order from public.attempt where id = :'aid')::uuid[]) limit 1 \\gset
select public.luu_cau(:'aid', :'qx', '{"choice": 0}')::text;
""")
    assert code(js(out[-1])) == "cau_khong_thuoc_bai"


def test_chon_tat_ca_cau_roi_nop(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + answer_all() + """
select public.nop_bai(:'aid')::text;
select public.luu_cau(:'aid', (select question_order[1] from public.attempt where id = :'aid'), '{"choice": 0}')::text;
select public.nop_bai(:'aid')::text;
select submitted_at is not null, retake_offered, fast_ratio from public.attempt where id = :'aid';
""")
    assert rc == 0, err
    r = js(out[-4])
    assert r["ok"] is True and r["data"]["fast_ratio"] == 0.0 and r["data"]["retake_offered"] is False
    assert code(js(out[-3])) == "da_nop" and code(js(out[-2])) == "da_nop"
    assert out[-1] == "t|f|0.000"


# ------------------------------------------------------------------ nop bai: han nop
def test_nop_bai_trong_thoi_gian_ung_hon(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + "update public.attempt set deadline_at = clock_timestamp() - interval '10 seconds' where id = :'aid';\n"
                       "select public.nop_bai(:'aid')->>'ok';")
    assert out[-1] == "true"


def test_nop_bai_sau_deadline_cong_30_giay_bi_tu_choi(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + "update public.attempt set deadline_at = clock_timestamp() - interval '31 seconds' where id = :'aid';\n"
                       "select public.nop_bai(:'aid')::text;\nselect submitted_at is null from public.attempt where id = :'aid';")
    assert code(js(out[-2])) == "qua_han_nop" and out[-1] == "t"


# ------------------------------------------------------------------ tra loi qua nhanh + lam lai
def test_fast_ratio_va_lam_lai_mot_lan(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + answer_all("0 seconds") + """
select public.nop_bai(:'aid')::text;
select public.bat_dau_thu_thach('%(CH1)s')::text;
select attempt_no, retake_offered, fast_ratio, flags::text from public.attempt order by attempt_no;
""")
    assert rc == 0, err
    r = js(out[-4])
    assert r["data"]["fast_ratio"] == 1.0 and r["data"]["retake_offered"] is True
    r2 = js(out[-3])
    assert r2["ok"] is True and r2["data"]["resumed"] is False and r2["data"]["attempt_no"] == 2
    assert out[-2].startswith("1|t|1.000|") and "too_fast" in out[-2]
    rc, out, err = beh(pg, "s1", start() + answer_all("0 seconds") + """
select public.nop_bai(:'aid')::text;
select public.bat_dau_thu_thach('%(CH1)s')->'data'->>'attempt_id' as aid2 \\gset
""" + answer_all("0 seconds").replace(":'aid'", ":'aid2'").replace("w4.aid", "w4.aid2") + """
select public.nop_bai(:'aid2')::text;
select public.bat_dau_thu_thach('%(CH1)s')::text;
""")
    assert rc == 0, err
    assert js(out[-2])["data"]["retake_offered"] is False          # luot 2 khong moi tiep
    assert code(js(out[-1])) == "da_lam_thu_thach"


def test_khong_nhanh_thi_khong_moi_lam_lai_va_khong_lam_lai_duoc(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + answer_all("20 seconds") + """
select public.nop_bai(:'aid')::text;
select public.bat_dau_thu_thach('%(CH1)s')::text;
""")
    assert js(out[-2])["data"]["retake_offered"] is False
    assert code(js(out[-1])) == "da_lam_thu_thach"


def test_lam_lai_chi_trong_cua_so(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + answer_all("0 seconds") + """
select public.nop_bai(:'aid')::text;
update public.challenge set opens_at = now() - interval '2 days', closes_at = clock_timestamp() - interval '1 second' where id = '%(CH1)s';
select public.bat_dau_thu_thach('%(CH1)s')::text;
""")
    assert code(js(out[-1])) == "ngoai_thoi_gian"


# ------------------------------------------------------------------ mat ket noi
def test_khoang_mat_ket_noi_chi_ghi_co(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select public.lay_de_thi(:'aid') is not null;
select coalesce(jsonb_array_length(flags -> 'reconnect'), 0) from public.attempt where id = :'aid';
update public.attempt set last_seen_at = clock_timestamp() - interval '60 seconds' where id = :'aid';
select public.lay_de_thi(:'aid') is not null;
select jsonb_array_length(flags -> 'reconnect'), (flags -> 'reconnect' -> 0 ->> 'gap_s')::int >= 59,
       deadline_at = (select deadline_at from public.attempt where id = :'aid') from public.attempt where id = :'aid';
select public.lay_de_thi(:'aid') is not null;
select jsonb_array_length(flags -> 'reconnect') from public.attempt where id = :'aid';
""")
    assert rc == 0, err
    assert out[-5] == "0" and out[-3] == "1|t|t" and out[-1] == "1"


def test_dong_ho_khong_dung_khi_mat_ket_noi(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select deadline_at as d0 from public.attempt where id = :'aid' \\gset
update public.attempt set last_seen_at = clock_timestamp() - interval '5 minutes' where id = :'aid';
select public.lay_de_thi(:'aid') is not null;
select deadline_at = :'d0' from public.attempt where id = :'aid';
""")
    assert out[-1] == "t"


def test_lay_de_thi_tiep_tuc_o_cau_dang_do(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + answer_all("20 seconds").replace("foreach q in array qs loop", "foreach q in array qs[1:2] loop") + """
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') = (select question_order[3]::text from public.attempt where id = :'aid'),
       (select count(*) from jsonb_array_elements(public.lay_de_thi(:'aid')->'data'->'questions') e where (e->>'answered')::boolean);
""")
    assert rc == 0, err
    assert out[-1] == "t|2"


# ------------------------------------------------------------------ ghi truc tiep bi chan
@pytest.mark.parametrize("actor", ["s1", "c1", "a1", "z1"])
def test_khong_ghi_truc_tiep_attempt_answer_score(pg, actor):  # noqa: F811
    for dml in (
        "insert into public.attempt (challenge_id, membership_id, deadline_at) select '%(CH1)s', id, now() + interval '1 hour' from public.membership where role = 'student' limit 1",
        "insert into public.score (challenge_id, membership_id, final_score, source) select '%(CH1)s', id, 10, 'manual' from public.membership where role = 'student' limit 1",
        "insert into public.question_key select id, '{}' from public.question limit 1",
        "insert into public.question (challenge_id, kind, body) values ('%(CH1)s', 'mcq', '{}')",
    ):
        rc, _, _ = pg.as_actor(actor, _sub(dml + ";"))
        assert rc != 0, (actor, dml)


@pytest.mark.parametrize("actor", ["s1", "c1", "a1"])
def test_khong_sua_attempt_answer_truc_tiep(pg, actor):  # noqa: F811
    s = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;" % U["s1"]
    for dml in ("update public.attempt set deadline_at = now() + interval '1 year'",
                "update public.attempt set submitted_at = null",
                "delete from public.attempt", "update public.answer set auto_score = 10", "delete from public.answer"):
        rc, out, _ = pg.psql(_sub("begin; " + s + " select public.bat_dau_thu_thach('%(CH1)s'); set local role authenticated; "
                                  "do $$ begin perform set_config('request.jwt.claim.sub', '" + U[actor] + "', true); end $$; "
                                  "with x as (" + dml + " returning 1) select 'N=' || count(*) from x; rollback;"))
        assert rc != 0 or out.splitlines()[-1] == "N=0", (actor, dml, out)


# ------------------------------------------------------------------ giao vien soan de
def _q(kind="mcq", body='{"stem": "s", "options": ["a", "b", "c"]}', **extra):
    d = {"kind": kind, "body": json.loads(body)}
    d.update(extra)
    return json.dumps(d)


def soan(ch, q, key):
    return "select public.soan_cau_hoi('%%(%s)s', '%s', '%s')::text;" % (ch, q, key)


def test_giao_vien_soan_cau_ghi_khoa_khong_doc_lai(pg):  # noqa: F811
    # dap an khong doc duoc qua authenticated: rc != 0 o cau cuoi; kiem phan ghi bang superuser
    rc, out, err = beh(pg, "c1", soan("CHP", _q(difficulty="hard", bank_group="g1"), '{"choice": 2}')
                       + soan("CHP", _q("numeric", '{"stem": "n"}', points=2), '{"value": 3.5, "tolerance": 0.1}')
                       + "select (select count(*) from public.question where challenge_id = '%(CHP)s'), "
                         "(select string_agg(answer_key::text, ';' order by answer_key::text) from public.question_key k "
                         "join public.question q on q.id = k.question_id where q.challenge_id = '%(CHP)s');")
    assert rc == 0, err
    assert js(out[-3])["ok"] is True and js(out[-2])["ok"] is True
    assert out[-1] == '2|{"choice": 2};{"value": 3.5, "tolerance": 0.1}'
    rc, out, err = pg.as_actor("c1", _sub(soan("CHP", _q(), '{"choice": 1}') + "select count(*) from public.question_key;"))
    assert rc != 0                                                   # van khong doc duoc dap an


@pytest.mark.parametrize("q,key", [
    (_q(body='{"stem": "s", "options": ["a"]}'), '{"choice": 0}'),                           # 1 dap an
    (_q(body='{"stem": "s", "options": ["a", "b"]}'), '{"choice": 2}'),                      # dap an ngoai pham vi
    (_q(body='{"stem": "s", "options": ["a", "b"]}'), '{}'),                                 # thieu dap an
    (_q(body='{"stem": "s", "options": ["a", 1]}'), '{"choice": 0}'),                        # lua chon khong phai chuoi
    (_q(body='{"stem": "s", "options": ["a", "b"], "answer_key": 0}'), '{"choice": 0}'),     # lo dap an trong noi dung
    (_q(body='{"stem": "s", "options": ["a", "b"]}', difficulty="impossible"), '{"choice": 0}'),
    (_q("numeric", '{"stem": "n"}'), '{"value": "x"}'),
    (_q("numeric", '{"stem": "n"}'), '{"value": 1, "tolerance": -1}'),
    (_q("upload", '{"stem": "u"}'), '{}'),                                                    # QUIZ khong co cau upload
    (_q("essay"), '{}'),
])
def test_soan_cau_sai_bi_tu_choi(pg, q, key):  # noqa: F811
    rc, out, err = beh(pg, "c1", soan("CHP", q, key) + "select count(*) from public.question where challenge_id = '%(CHP)s';")
    assert rc == 0, err
    assert js(out[-2])["ok"] is False and out[-1] == "0"


@pytest.mark.parametrize("actor", ["s1", "s3", "p1", "a2", "o1"])
def test_nguoi_ngoai_khong_soan_cau(pg, actor):  # noqa: F811
    rc, out, err = beh(pg, actor, soan("CHP", _q(), '{"choice": 0}'))
    assert code(js(out[-1])) == "khong_du_quyen"


def test_staff_khong_duoc_gan_khong_soan_cau(pg):  # noqa: F811
    # c1 duoc gan SU, khong duoc gan SX: tao challenge SX bang superuser roi thu soan
    rc, out, err = beh(pg, "c1", "insert into public.challenge (id, club_id, kind, duration_sec, opens_at, closes_at) "
                       "values ('%(CHM)s', '%(SX)s', 'QUIZ', 600, now(), now() + interval '1 day'); " + soan("CHM", _q(), '{"choice": 0}'))
    assert code(js(out[-1])) == "khong_du_quyen"


def test_khoa_cau_hinh_khi_da_co_luot_lam_chi_tiet(pg):  # noqa: F811
    def run(dml):
        script = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$; select public.bat_dau_thu_thach('%(CH1)s');\n"
                  "set local role authenticated;\n"
                  "do $$ begin perform set_config('request.jwt.claim.sub', '%(c1)s', true); end $$;\n"
                  "with x as (" + dml + " returning 1) select 'N=' || count(*) from x;\n")
        rc, out, err = pg.psql("begin; " + _sub(script) + " rollback;")
        return rc, (out.splitlines() or [""])[-1], err
    assert run("update public.challenge set closes_at = closes_at + interval '1 hour' where id = '%(CH1)s'")[1] == "N=1"
    assert run("update public.challenge set closes_at = closes_at - interval '1 hour' where id = '%(CH1)s'")[0] != 0
    assert run("update public.challenge set title = 'moi' where id = '%(CH1)s'")[0] != 0
    assert run("update public.challenge set pass_mark = 0 where id = '%(CH1)s'")[0] != 0
    assert run("delete from public.question where challenge_id = '%(CH1)s'")[1] == "N=0"
    assert run("delete from public.challenge where id = '%(CH1)s'")[1] == "N=0"


def test_soan_cau_khi_da_khoa_tra_loi_loi(pg):  # noqa: F811
    script = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$; select public.bat_dau_thu_thach('%(CH1)s');\n"
              "do $$ begin perform set_config('request.jwt.claim.sub', '%(c1)s', true); end $$;\n" + soan("CH1", _q(), '{"choice": 0}'))
    rc, out, err = pg.psql("begin; " + _sub(script) + " rollback;")
    assert code(js(out.splitlines()[-1])) == "thu_thach_da_khoa"


# ------------------------------------------------------------------ challenge: quyen ghi
def _ins_ch(club, **kw):
    cols = dict(kind="'QUIZ'", duration_sec="600", opens_at="now()", closes_at="now() + interval '1 day'")
    cols.update(kw)
    return ("insert into public.challenge (club_id, %s) values ('%%(%s)s', %s)"
            % (", ".join(cols), club, ", ".join(str(v) for v in cols.values())))


@pytest.mark.parametrize("name,actor,dml,ok", [
    ("staff tao thu thach cho CLB duoc gan khi OPEN", "c1", _ins_ch("SU"), False),   # SU da co CHSU (unique)
    ("admin tao thu thach SX khi OPEN", "a1", _ins_ch("SX"), True),
    ("staff tao thu thach SX (khong duoc gan)", "c1", _ins_ch("SX"), False),
    ("staff tao thu thach CLB LIMITED", "c1", _ins_ch("L1"), False),
    ("admin tao thu thach CLB LIMITED", "a1", _ins_ch("L1"), False),
    ("admin truong khac tao", "a2", _ins_ch("SX"), False),
    ("hoc sinh tao", "s1", _ins_ch("SX"), False),
    ("phu huynh tao", "p1", _ins_ch("SX"), False),
    ("mix sai khoa", "a1", _ins_ch("SX", mix="'{\"extreme\": 3}'"), False),
    ("mix tong 0", "a1", _ins_ch("SX", mix="'{\"easy\": 0}'"), False),
    ("mix so am", "a1", _ins_ch("SX", mix="'{\"easy\": -1}'"), False),
    ("mix thap phan", "a1", _ins_ch("SX", mix="'{\"easy\": 1.5}'"), False),
    ("closes truoc opens", "a1", _ins_ch("SX", closes_at="now() - interval '1 day'"), False),
    ("pass_mark 11", "a1", _ins_ch("SX", pass_mark="11"), False),
    ("duration 5 giay", "a1", _ins_ch("SX", duration_sec="5"), False),
    ("sua title (chua co luot) boi staff", "c1", "update public.challenge set title = 'x' where id = '%(CHP)s'", True),
    ("sua title boi staff khac CLB", "c1", "update public.challenge set title = 'x' where id = '%(CHM)s'", False),
    ("sua kind", "a1", "update public.challenge set kind = 'MEDIA' where id = '%(CHP)s'", False),
    ("sua club_id", "a1", "update public.challenge set club_id = '%(SX)s' where id = '%(CHP)s'", False),
    ("hoc sinh sua", "s1", "update public.challenge set title = 'x' where id = '%(CH1)s'", False),
    ("admin truong khac sua", "a2", "update public.challenge set title = 'x' where id = '%(CHP)s'", False),
    ("staff xoa thu thach chua co luot lam", "c1", "delete from public.challenge where id = '%(CHP)s'", True),
    ("hoc sinh xoa", "s1", "delete from public.challenge where id = '%(CH1)s'", False),
    ("admin truong khac xoa", "a2", "delete from public.challenge where id = '%(CHP)s'", False),
])
def test_challenge_quyen_ghi(pg, name, actor, dml, ok):  # noqa: F811
    assert pg.changes(actor, _sub(dml)) is ok, name


def test_challenge_audit_va_khong_lo_dap_an(pg):  # noqa: F811
    rc, out, err = beh(pg, "c1", "update public.challenge set title = 'moi' where id = '%(CHP)s'; "
                       + soan("CHP", _q(), '{"choice": 1}')
                       + "select count(*) from public.audit_log where entity in ('challenge', 'question');"
                         "select count(*) from public.audit_log where entity = 'question' and (before::text ~ 'answer_key|choice\"' or after::text ~ 'answer_key');")
    assert rc == 0, err
    assert int(out[-2]) >= 2 and out[-1] == "0"


# ------------------------------------------------------------------ nguoi cham
def test_grader_assignment_quyen(pg):  # noqa: F811
    pre = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$; select public.bat_dau_thu_thach('%(CH1)s');\n")

    def run(actor, dml, role="authenticated"):
        script = (pre + "set local role %s;\n do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;\n"
                  "with x as (%s returning 1) select 'N=' || count(*) from x;\n" % (role, U[actor], dml))
        rc, out, err = pg.psql("begin; " + _sub(script) + " rollback;")
        return rc == 0 and (out.splitlines() or [""])[-1] == "N=1"
    ins = "insert into public.grader_assignment (attempt_id, slot, grader_user_id) select id, 1, '%s' from public.attempt"
    assert run("a1", ins % U["c1"])
    assert not run("a1", ins % U["s1"])            # khong phai club_staff
    assert not run("a1", ins % U["a1"])
    assert not run("c1", ins % U["c1"])            # staff khong tu phan cong
    assert not run("a2", ins % U["c1"])
    assert not run("s1", ins % U["c1"])


def test_grader_chi_sua_diem_cua_minh(pg):  # noqa: F811
    s = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$; select public.bat_dau_thu_thach('%(CH1)s');\n"
         "insert into public.grader_assignment (attempt_id, slot, grader_user_id) select id, 1, '%(c1)s' from public.attempt;\n"
         "set local role authenticated;\n")

    def run(actor, dml):
        script = s + "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;\nwith x as (%s returning 1) select 'N=' || count(*) from x;" % (U[actor], dml)
        rc, out, err = pg.psql("begin; " + _sub(script) + " rollback;")
        return rc == 0 and out.splitlines()[-1] == "N=1"
    assert run("c1", "update public.grader_assignment set score = 7")
    assert not run("c1", "update public.grader_assignment set score = 11")
    assert not run("c1", "update public.grader_assignment set grader_user_id = '%(a1)s'")
    assert not run("a1", "update public.grader_assignment set score = 7")
    assert not run("s1", "update public.grader_assignment set score = 7")
    # doc: nguoi cham va admin thay dong; hoc sinh khong
    for actor, n in (("c1", "1"), ("a1", "1"), ("s1", "0"), ("a2", "0")):
        rc, out, err = pg.psql("begin; " + _sub(s + "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;\n"
                                                "select count(*) from public.grader_assignment;" % U[actor]) + " rollback;")
        assert out.splitlines()[-1] == n, (actor, out)


def test_khong_tao_thu_thach_khi_hoc_ky_da_dong(pg):  # noqa: F811
    s = ("update public.term set phase = 'CLOSED' where id = '%(TO)s'; ")
    rc, out, _ = pg.as_actor("a1", _sub(s + "select 1;"))   # chi de kiem tra cu phap; quyen ghi duoc kiem o duoi
    sql = (s + "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%(a1)s', true); end $$; "
           "insert into public.challenge (club_id, kind, duration_sec, opens_at, closes_at) "
           "values ('%(SX)s', 'QUIZ', 600, now(), now() + interval '1 day');")
    rc, out, err = pg.psql("begin; " + _sub(sql) + " rollback;")
    assert rc != 0 and "row-level security" in err


def test_soan_cau_sua_theo_id_doi_noi_dung_do_kho_va_dap_an(pg):  # noqa: F811
    rc, out, err = beh(pg, "c1", soan("CHP", _q(body='{"stem": "cu", "options": ["a", "b", "c"]}', difficulty="easy"), '{"choice": 0}')
                       + "\nselect id as qid from public.question where challenge_id = '%(CHP)s' \\gset\n"
                       "select public.soan_cau_hoi('%(CHP)s', jsonb_build_object('id', :'qid', 'kind', 'mcq', "
                       "'body', '{\"stem\": \"moi\", \"options\": [\"x\", \"y\"]}'::jsonb, 'difficulty', 'hard'), '{\"choice\": 1}')::text;\n"
                       "select body ->> 'stem', difficulty, (select answer_key::text from public.question_key where question_id = :'qid'),"
                       " (select count(*) from public.question where challenge_id = '%(CHP)s') from public.question where id = :'qid';")
    assert rc == 0, err
    assert js(out[-2])["ok"] is True
    assert out[-1] == 'moi|hard|{"choice": 1}|1'


def test_sua_hong_khong_de_lai_dap_an_cu(pg):  # noqa: F811
    for bad_q, bad_key in (("'difficulty', 'impossible'", '{"choice": 0}'), ("'difficulty', 'hard'", '{"choice": 9}')):
        rc, out, err = beh(pg, "c1", soan("CHP", _q(body='{"stem": "cu", "options": ["a", "b", "c"]}', difficulty="easy"), '{"choice": 2}')
                           + "\nselect id as qid from public.question where challenge_id = '%(CHP)s' \\gset\n"
                           "select public.soan_cau_hoi('%(CHP)s', jsonb_build_object('id', :'qid', 'kind', 'mcq', "
                           "'body', '{\"stem\": \"moi\", \"options\": [\"x\", \"y\"]}'::jsonb, " + bad_q + "), '" + bad_key + "')::text;\n"
                           "select body ->> 'stem', difficulty, (select answer_key::text from public.question_key where question_id = :'qid')"
                           " from public.question where id = :'qid';")
        assert rc == 0, err
        assert code(js(out[-2])) == "cau_hoi_khong_hop_le"
        assert out[-1] == 'cu|easy|{"choice": 2}', out[-1]


def test_sua_cau_cua_thu_thach_khac_bi_tu_choi(pg):  # noqa: F811
    rc, out, err = beh(pg, "a1", soan("CHP", _q(), '{"choice": 0}')
                       + "\nselect id as qid from public.question where challenge_id = '%(CHP)s' \\gset\n"
                       "select public.soan_cau_hoi('%(CH1)s', jsonb_build_object('id', :'qid', 'kind', 'mcq', "
                       "'body', '{\"stem\": \"x\", \"options\": [\"x\", \"y\"]}'::jsonb), '{\"choice\": 1}')::text;")
    assert js(out[-1])["ok"] is False
