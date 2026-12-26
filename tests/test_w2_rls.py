"""W2 L1: ma tran RLS cho web/neon/migrations/*_w2_dinh_danh.sql.

Chay tren Postgres THUONG (khong can Neon): web/neon/tests/stub_neon.sql dung neon_auth."user", auth.uid(),
cac vai anonymous/authenticated. Moi lan thu ghi deu bao trong BEGIN ... ROLLBACK nen khong lam ban du lieu.

Nguon Postgres, theo thu tu:
  1. W2_PG_HOST (CI: service postgres:16; doc PGUSER/PGPASSWORD/PGPORT nhu libpq) -> tao CSDL tam rieng.
  2. Tu dung cum Postgres tam bang initdb (neu la root thi chay bang nguoi dung `postgres`).
  3. Khong co ca hai -> bo qua (skip), de tests.yml khong do.

C1: migration da viet thang cho Neon. SQL cua test (viet kieu Supabase) di qua chuyen_doi.sang_neon.
C8: bo nen stub_supabase va bien W2_DB_KIEU; ma tran chi chay tren nen Neon.
"""

import glob
import os
import shutil
import subprocess
import tempfile
import uuid

import pytest

import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "neon"))
import chuyen_doi  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEON = os.path.join(ROOT, "web", "neon")
MIGRATIONS = sorted(glob.glob(os.path.join(NEON, "migrations", "*.sql")))
STUB = os.path.join(NEON, "tests", "stub_neon.sql")
KIEU = "neon"
NEN = [STUB]
PG_BIN_CANDIDATES = sorted(glob.glob("/usr/lib/postgresql/*/bin"), reverse=True)

# ------------------------------------------------------------------ ten doc duoc -> uuid
NAMES = ["a1", "a2", "s1", "s2", "s3", "p1", "p2", "c1", "x1", "o1", "z1", "n1"]
U = {n: "00000000-0000-0000-0000-%012d" % (i + 1) for i, n in enumerate(NAMES)}
ORG1 = "00000000-0000-0000-0000-00000000f001"
ORG2 = "00000000-0000-0000-0000-00000000f002"
INV1 = "00000000-0000-0000-0000-0000000000b1"
INV2 = "00000000-0000-0000-0000-0000000000b2"
CON1 = "00000000-0000-0000-0000-0000000000c1"
CON3 = "00000000-0000-0000-0000-0000000000c3"
NOT1 = "00000000-0000-0000-0000-0000000000d1"
NOT2 = "00000000-0000-0000-0000-0000000000d2"
REV = {v: k for k, v in U.items()}
REV.update({ORG1: "O1", ORG2: "O2", INV1: "i1", INV2: "i2", CON1: "cs1", CON3: "cs3", NOT1: "nt1", NOT2: "nt2"})
# Cac nguoi dung: a1 admin O1, a2 admin O2, s1/s2 hoc sinh O1, s3 hoc sinh O2, p1 phu huynh DA xac minh cua s1,
# p2 phu huynh CHUA xac minh cua s2, c1 club_staff O1, x1 school_admin dang cho duyet O1, o1 khong thuoc truong nao,
# z1 platform admin, n1 co tai khoan nhung chua co profile.

FIXTURE = """
insert into auth.users (id, email) values %(users)s;
insert into public.profile (user_id, full_name, dob_year) select id, 'u' || right(id::text, 2), 2008 from auth.users where id <> '%(n1)s';
insert into public.organization (id, name, slug, status) values
  ('%(O1)s', 'Truong 1', 'o1', 'active'), ('%(O2)s', 'Truong 2', 'o2', 'active');
insert into public.membership (org_id, user_id, role, status, student_code) values
  ('%(O1)s', '%(a1)s', 'school_admin', 'active', null),
  ('%(O2)s', '%(a2)s', 'school_admin', 'active', null),
  ('%(O1)s', '%(s1)s', 'student', 'active', 'S001'),
  ('%(O1)s', '%(s2)s', 'student', 'active', 'S002'),
  ('%(O2)s', '%(s3)s', 'student', 'active', 'S001'),
  ('%(O1)s', '%(c1)s', 'club_staff', 'active', null),
  ('%(O1)s', '%(x1)s', 'school_admin', 'pending', null);
insert into public.guardian_link (parent_user_id, student_user_id, org_id, verified_at) values
  ('%(p1)s', '%(s1)s', '%(O1)s', now()), ('%(p2)s', '%(s2)s', '%(O1)s', null);
insert into public.invite (id, org_id, role, code, created_by) values
  ('%(i1)s', '%(O1)s', 'student', 'AAAAAAAAAA', '%(a1)s'), ('%(i2)s', '%(O2)s', 'student', 'BBBBBBBBBB', '%(a2)s');
insert into public.consent (id, user_id, org_id, kind, version) values
  ('%(cs1)s', '%(s1)s', '%(O1)s', 'tos', 'v1'), ('%(cs3)s', '%(s3)s', '%(O2)s', 'tos', 'v1');
insert into public.notification (id, user_id, org_id, kind) values
  ('%(n1id)s', '%(s1)s', '%(O1)s', 'x'), ('%(n2id)s', '%(s2)s', '%(O1)s', 'x');
insert into public.email_quota (day, sent) values (current_date, 5);
insert into public.platform_admin (user_id) values ('%(z1)s');
-- LT4: PA mac dinh khong doc du lieu hoc sinh; fixture mo khoa khan cho z1 o ca hai truong (1 gio) de ma tran giu nghia cu.
-- tests/test_lt4_mo_khoa_khan.py kiem rieng truong hop KHONG mo khoa.
insert into public.mo_khoa_khan (pa_user_id, org_id, ly_do, het_luc) values
  ('%(z1)s', '%(O1)s', 'Fixture W2: mo khoa de kiem ma tran', now() + interval '1 hour'),
  ('%(z1)s', '%(O2)s', 'Fixture W2: mo khoa de kiem ma tran', now() + interval '1 hour');
"""


def _fixture_sql():
    users = ", ".join("('%s', '%s@t.test')" % (U[n], n) for n in NAMES)
    d = dict(U)
    d.update(users=users, O1=ORG1, O2=ORG2, i1=INV1, i2=INV2, cs1=CON1, cs3=CON3, n1id=NOT1, n2id=NOT2)
    return FIXTURE % d


# ------------------------------------------------------------------ nguon Postgres
class Pg:
    def __init__(self, env, db):
        self.env, self.db = env, db

    def psql(self, script, ok_rc=(0,), migration=False):
        """SQL cua test (viet kieu Supabase) duoc doi sang kieu Neon; nen + migration (migration=True) giu nguyen."""
        if not migration:
            script = chuyen_doi.sang_neon(script)
        r = subprocess.run(
            ["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", self.db, "-f", "-"],
            input=script, capture_output=True, text=True, env=self.env,
        )
        return r.returncode, r.stdout.strip(), r.stderr.strip()

    def as_actor(self, actor, body):
        """Chay `body` voi vai Postgres + uid cua actor, trong giao dich bi huy."""
        if actor == "anon":
            pre = "set local role anon;"
        elif actor == "service_role":
            pre = "set local role service_role;"
        else:
            pre = "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;" % U[actor]
        return self.psql("begin; %s %s rollback;" % (pre, body))

    def read(self, actor, table, expr):
        rc, out, _ = self.as_actor(actor, "select string_agg(distinct (%s)::text, ' ') from public.%s;" % (expr, table))
        if rc != 0 or not out:
            return None if rc != 0 else set()
        for k, v in sorted(REV.items(), key=lambda kv: -len(kv[0])):
            out = out.replace(k, v)
        return set(out.split())

    def changes(self, actor, dml):
        """True neu cau lenh DML co hieu luc tren >= 1 dong; False neu bi RLS/quyen/trigger tu choi."""
        rc, out, _ = self.as_actor(actor, "with x as (%s returning 1) select 'N=' || count(*) from x;" % dml.rstrip(";"))
        return rc == 0 and out.endswith("N=1")


def _find_bin():
    for d in PG_BIN_CANDIDATES:
        if os.path.exists(os.path.join(d, "initdb")):
            return d
    return None


def _start_local():
    bindir = _find_bin()
    if not bindir or not shutil.which("psql"):
        pytest.skip("khong co Postgres de chay ma tran RLS")
    base = tempfile.mkdtemp(prefix="w2pg")
    os.chmod(base, 0o755)
    prefix = []
    if os.geteuid() == 0:
        if subprocess.run(["id", "postgres"], capture_output=True).returncode != 0:
            pytest.skip("la root nhung khong co nguoi dung `postgres` de chay Postgres")
        shutil.chown(base, user="postgres")
        prefix = ["runuser", "-u", "postgres", "--"]
    data = os.path.join(base, "data")
    r = subprocess.run(prefix + [os.path.join(bindir, "initdb"), "-D", data, "-A", "trust"], capture_output=True, text=True)
    if r.returncode != 0:
        shutil.rmtree(base, ignore_errors=True)
        pytest.skip("initdb that bai: " + r.stderr[-200:])
    r = subprocess.run(
        prefix + [os.path.join(bindir, "pg_ctl"), "-D", data, "-o", "-k %s -c listen_addresses=''" % base,
                  "-w", "-l", os.path.join(base, "log"), "start"], capture_output=True, text=True)
    if r.returncode != 0:
        shutil.rmtree(base, ignore_errors=True)
        pytest.skip("khong khoi dong duoc Postgres tam: " + r.stderr[-200:])
    env = dict(os.environ, PGHOST=base, PGUSER="postgres", PGOPTIONS="-c client_min_messages=warning")
    env.pop("PGPASSWORD", None)

    def stop():
        subprocess.run(prefix + [os.path.join(bindir, "pg_ctl"), "-D", data, "-m", "immediate", "stop"], capture_output=True)
        shutil.rmtree(base, ignore_errors=True)

    return env, stop


@pytest.fixture(scope="module")
def pg():
    stop = None
    if os.environ.get("W2_PG_HOST"):
        env = dict(os.environ, PGHOST=os.environ["W2_PG_HOST"], PGOPTIONS="-c client_min_messages=warning")
        env.setdefault("PGUSER", "postgres")
        # CI4: chay nhieu tien trinh (pytest-xdist) thi moi tien trinh dung mot may chu rieng, theo cong trong W2_PG_CONG.
        tt = os.environ.get("PYTEST_XDIST_WORKER", "")
        if os.environ.get("W2_PG_CONG") and tt:
            env["PGPORT"] = os.environ["W2_PG_CONG"].split()[int(tt[2:])]
    else:
        env, stop = _start_local()
    db = "w2_rls_" + uuid.uuid4().hex[:8]
    try:
        r = subprocess.run(["psql", "-X", "-q", "-d", "postgres", "-c", "create database %s" % db],
                           capture_output=True, text=True, env=env)
        if r.returncode != 0:
            pytest.skip("khong tao duoc CSDL tam: " + r.stderr[-200:])
        p = Pg(env, db)
        for f in NEN + MIGRATIONS:
            rc, _, err = p.psql(open(f, encoding="utf-8").read(), migration=True)
            assert rc == 0, "%s: %s" % (os.path.basename(f), err)
        rc, _, err = p.psql(_fixture_sql())
        assert rc == 0, "fixture: " + err
        yield p
    finally:
        if stop:
            stop()
        else:
            subprocess.run(["psql", "-X", "-q", "-d", "postgres", "-c", "drop database if exists %s" % db],
                           capture_output=True, env=env)


# ------------------------------------------------------------------ cau truc: RLS bat, ham ghim search_path, khong co policy cho anon
def test_moi_bang_bat_rls(pg):
    rc, out, _ = pg.psql("select string_agg(relname, ' ' order by relname) from pg_class c join pg_namespace n "
                         "on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;")
    assert rc == 0 and out == "", "bang chua bat RLS: " + out


def test_ham_security_definer_ghim_search_path(pg):
    rc, out, _ = pg.psql("select string_agg(proname, ' ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace "
                         "where n.nspname = 'public' and prosecdef and not ('search_path=\"\"' = any (coalesce(proconfig, '{}')));")
    assert rc == 0 and out == "", "ham SECURITY DEFINER thieu search_path: " + out
    rc, out, _ = pg.psql("select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace "
                         "where n.nspname = 'public' and prosecdef;")
    assert int(out) >= 6


def test_khong_policy_nao_cho_anon_hoac_public(pg):
    rc, out, _ = pg.psql("select string_agg(tablename || '.' || policyname, ' ') from pg_policies "
                         "where schemaname = 'public' and (roles && array['anon', 'public']::name[] or roles <> '{authenticated}');")
    assert rc == 0 and out == "", out


TABLES = ["profile", "organization", "membership", "guardian_link", "invite", "consent", "audit_log",
          "notification", "email_quota", "platform_admin"]


@pytest.mark.parametrize("table", TABLES)
def test_anon_khong_doc_khong_ghi(pg, table):
    rc, out, _ = pg.as_actor("anon", "select count(*) from public.%s;" % table)
    assert rc != 0 or out == "0"
    rc, _, _ = pg.as_actor("anon", "insert into public.%s select * from public.%s limit 0;" % (table, table))
    assert rc != 0  # khong co quyen INSERT


# ------------------------------------------------------------------ doc: moi vai x moi bang
ALL = set(NAMES) - {"n1"}  # n1 khong co profile
ACTORS = ["anon", "a1", "a2", "s1", "s2", "s3", "p1", "p2", "c1", "x1", "o1", "z1", "n1"]

READS = {
    # bang: (bieu thuc khoa, {vai: tap mong doi}); thieu = tap rong
    "profile": ("user_id", {
        "a1": {"a1", "s1", "s2", "c1", "x1"}, "a2": {"a2", "s3"}, "s1": {"s1"}, "s2": {"s2"}, "s3": {"s3"},
        # LT4: PA chi doc ho so cua nguoi thuoc truong dang mo khoa khan (o1 khong thuoc truong nao).
        "p1": {"p1", "s1"}, "p2": {"p2"}, "c1": {"c1"}, "x1": {"x1"}, "o1": {"o1"}, "z1": ALL - {"o1"}}),
    "organization": ("id", {
        "a1": {"O1"}, "a2": {"O2"}, "s1": {"O1"}, "s2": {"O1"}, "s3": {"O2"}, "p1": {"O1"}, "c1": {"O1"},
        "x1": {"O1"}, "z1": {"O1", "O2"}}),
    "membership": ("user_id", {
        "a1": {"a1", "s1", "s2", "c1", "x1"}, "a2": {"a2", "s3"}, "s1": {"s1"}, "s2": {"s2"}, "s3": {"s3"},
        "p1": {"s1"}, "c1": {"c1"}, "x1": {"x1"}, "z1": {"a1", "a2", "s1", "s2", "s3", "c1", "x1"}}),
    "guardian_link": ("parent_user_id || '>' || student_user_id", {
        "a1": {"p1>s1", "p2>s2"}, "s1": {"p1>s1"}, "s2": {"p2>s2"}, "p1": {"p1>s1"}, "p2": {"p2>s2"},
        "z1": {"p1>s1", "p2>s2"}}),
    "invite": ("id", {"a1": {"i1"}, "a2": {"i2"}, "z1": {"i1", "i2"}}),
    "consent": ("id", {"s1": {"cs1"}, "s3": {"cs3"}, "a1": {"cs1"}, "a2": {"cs3"}, "z1": {"cs1", "cs3"}}),
    "audit_log": ("org_id", {"a1": {"O1"}, "a2": {"O2"}, "z1": {"O1", "O2"}}),
    "notification": ("id", {"s1": {"nt1"}, "s2": {"nt2"}}),
    "email_quota": ("day", {}),  # gia tri la ngay hom nay; kiem rieng ben duoi
    "platform_admin": ("user_id", {}),
}


@pytest.mark.parametrize("table", [t for t in READS if t != "email_quota"])
@pytest.mark.parametrize("actor", ACTORS)
def test_doc(pg, table, actor):
    expr, exp = READS[table]
    got = pg.read(actor, table, expr)
    want = exp.get(actor, set())
    if got is None:  # bi chan han (khong co quyen SELECT) = rong
        got = set()
    assert got == want, "%s doc %s: duoc %s, mong doi %s" % (actor, table, sorted(got), sorted(want))


@pytest.mark.parametrize("actor", ACTORS)
def test_doc_email_quota(pg, actor):
    got = pg.read(actor, "email_quota", "sent")
    assert (got or set()) == ({"5"} if actor == "z1" else set())


# ------------------------------------------------------------------ ghi: (ten, vai, DML, co hieu luc?)
def _ins_member(org, user, role="student", status="active"):
    return "insert into public.membership (org_id, user_id, role, status) values ('%s','%s','%s','%s')" % (org, user, role, status)


def _upd(table, sets, where):
    return "update public.%s set %s where %s" % (table, sets, where)


WRITES = [
    # --- profile
    ("profile: tu them cua minh", "n1", "insert into public.profile (user_id, full_name) values ('%s','x')" % U["n1"], True),
    ("profile: them cho nguoi khac", "s1", "insert into public.profile (user_id, full_name) values ('%s','x')" % U["n1"], False),
    ("profile: sua cua minh", "s1", _upd("profile", "full_name='moi'", "user_id='%s'" % U["s1"]), True),
    ("profile: sua cua hoc sinh khac", "s1", _upd("profile", "full_name='x'", "user_id='%s'" % U["s2"]), False),
    ("profile: admin khong sua ho so hoc sinh", "a1", _upd("profile", "full_name='x'", "user_id='%s'" % U["s1"]), False),
    ("profile: khong ai xoa", "s1", "delete from public.profile where user_id='%s'" % U["s1"], False),
    ("profile: PA cung khong xoa qua API", "z1", "delete from public.profile where user_id='%s'" % U["s1"], False),
    # --- organization
    ("org: admin sua ten", "a1", _upd("organization", "name='Ten moi'", "id='%s'" % ORG1), True),
    ("org: admin sua settings", "a1", _upd("organization", "settings='{\"a\":1}'", "id='%s'" % ORG1), True),
    ("org: admin tu doi status", "a1", _upd("organization", "status='suspended'", "id='%s'" % ORG1), False),
    ("org: admin doi slug", "a1", _upd("organization", "slug='hack'", "id='%s'" % ORG1), False),
    ("org: admin tu ky consent", "a1", _upd("organization", "data_consent_signed_at=now()", "id='%s'" % ORG1), False),
    ("org: admin sua truong khac", "a1", _upd("organization", "name='x'", "id='%s'" % ORG2), False),
    ("org: hoc sinh sua", "s1", _upd("organization", "name='x'", "id='%s'" % ORG1), False),
    ("org: admin dang cho duyet sua", "x1", _upd("organization", "name='x'", "id='%s'" % ORG1), False),
    ("org: admin them truong", "a1", "insert into public.organization (name, slug) values ('x', 'moi-1')", False),
    ("org: nguoi la tu them truong", "o1", "insert into public.organization (name, slug) values ('x', 'moi-1')", False),
    ("org: PA them truong", "z1", "insert into public.organization (name, slug) values ('x', 'moi-1')", True),
    ("org: PA duyet", "z1", _upd("organization", "status='suspended'", "id='%s'" % ORG1), True),
    ("org: admin xoa", "a1", "delete from public.organization where id='%s'" % ORG1, False),
    ("org: PA xoa", "z1", "delete from public.organization where id='%s'" % ORG2, True),
    # --- membership
    ("mem: admin moi HS vao truong minh", "a1", _ins_member(ORG1, U["n1"], status="invited"), True),
    ("mem: admin them thang o trang thai active", "a1", _ins_member(ORG1, U["n1"]), False),
    ("mem: admin them thang o trang thai pending", "a1", _ins_member(ORG1, U["n1"], status="pending"), False),
    ("mem: admin gan HS truong khac vao truong minh (active)", "a1", _ins_member(ORG1, U["s3"]), False),
    ("mem: admin gia org_id (truong khac)", "a1", _ins_member(ORG2, U["n1"], status="invited"), False),
    ("mem: admin truong 2 them vao truong 1", "a2", _ins_member(ORG1, U["n1"], status="invited"), False),
    ("mem: HS tu them school_admin", "s1", _ins_member(ORG1, U["s1"], "school_admin"), False),
    ("mem: nguoi la tu them vao truong", "o1", _ins_member(ORG1, U["o1"], "student", "pending"), False),
    ("mem: club_staff them", "c1", _ins_member(ORG1, U["n1"]), False),
    ("mem: admin dang cho duyet them", "x1", _ins_member(ORG1, U["n1"]), False),
    ("mem: HS tu nang vai len school_admin", "s1", _upd("membership", "role='school_admin'", "user_id='%s'" % U["s1"]), False),
    ("mem: admin cho duyet tu duyet minh", "x1", _upd("membership", "status='active'", "user_id='%s'" % U["x1"]), False),
    ("mem: admin cho duyet tu doi vai", "x1", _upd("membership", "role='student'", "user_id='%s'" % U["x1"]), False),
    ("mem: admin duyet admin cho duyet", "a1", _upd("membership", "status='active'", "user_id='%s'" % U["x1"]), True),
    ("mem: admin duyet khi o truong khac", "a2", _upd("membership", "status='active'", "user_id='%s'" % U["x1"]), False),
    ("mem: admin tu doi vai cua minh", "a1", _upd("membership", "role='club_staff'", "user_id='%s'" % U["a1"]), False),
    ("mem: admin tu doi trang thai cua minh", "a1", _upd("membership", "status='pending'", "user_id='%s'" % U["a1"]), False),
    ("mem: admin sua HS truong khac", "a1", _upd("membership", "class_name='10A'", "user_id='%s'" % U["s3"]), False),
    ("mem: admin sua lop HS truong minh", "a1", _upd("membership", "class_name='10A'", "user_id='%s'" % U["s1"]), True),
    ("mem: admin chuyen HS sang truong khac", "a1", _upd("membership", "org_id='%s'" % ORG2, "user_id='%s'" % U["s1"]), False),
    ("mem: admin dat joined_at khi them", "a1", "insert into public.membership (org_id, user_id, role, status, joined_at) values ('%s','%s','student','invited', now())" % (ORG1, U["n1"]), False),
    ("mem: admin sua joined_at", "a1", _upd("membership", "joined_at=now() - interval '1 day'", "user_id='%s'" % U["s1"]), False),
    ("mem: admin sua left_at", "a1", _upd("membership", "left_at=now()", "user_id='%s'" % U["s1"]), False),
    ("mem: admin ha active xuong pending", "a1", _upd("membership", "status='pending'", "user_id='%s'" % U["s1"]), False),
    ("mem: admin dat lai invited", "a1", _upd("membership", "status='invited'", "user_id='%s'" % U["s1"]), False),
    ("mem: admin cho HS (da vao truong) roi truong", "a1", _upd("membership", "status='left'", "user_id='%s'" % U["s1"]), True),
    ("mem: HS tu roi truong", "s1", _upd("membership", "status='left'", "user_id='%s'" % U["s1"]), True),
    ("mem: HS tu doi ma HS", "s1", _upd("membership", "student_code='S999'", "user_id='%s'" % U["s1"]), False),
    ("mem: HS sua HS khac", "s1", _upd("membership", "status='left'", "user_id='%s'" % U["s2"]), False),
    ("mem: phu huynh sua con", "p1", _upd("membership", "status='left'", "user_id='%s'" % U["s1"]), False),
    ("mem: club_staff sua", "c1", _upd("membership", "class_name='x'", "user_id='%s'" % U["s1"]), False),
    ("mem: HS xoa dong cua minh", "s1", "delete from public.membership where user_id='%s'" % U["s1"], False),
    ("mem: admin xoa", "a1", "delete from public.membership where user_id='%s'" % U["s1"], False),
    ("mem: PA xoa", "z1", "delete from public.membership where user_id='%s'" % U["s1"], True),
    ("mem: PA them active", "z1", _ins_member(ORG1, U["n1"]), True),
    ("mem: PA duyet admin dau tien", "z1", _upd("membership", "status='active'", "user_id='%s'" % U["x1"]), True),
    # --- guardian_link
    ("gl: admin lien ket", "a1", "insert into public.guardian_link (parent_user_id, student_user_id, org_id) values ('%s','%s','%s')" % (U["p1"], U["s2"], ORG1), True),
    ("gl: admin O1 lien ket voi HS truong O2 (da xac minh)", "a1", "insert into public.guardian_link (parent_user_id, student_user_id, org_id, verified_at) values ('%s','%s','%s', now())" % (U["a1"], U["s3"], ORG1), False),
    ("gl: admin O1 lien ket voi HS truong O2 (chua xac minh)", "a1", "insert into public.guardian_link (parent_user_id, student_user_id, org_id) values ('%s','%s','%s')" % (U["a1"], U["s3"], ORG1), False),
    ("gl: admin lien ket voi nguoi khong phai HS", "a1", "insert into public.guardian_link (parent_user_id, student_user_id, org_id) values ('%s','%s','%s')" % (U["p1"], U["c1"], ORG1), False),
    ("gl: admin xac nhan lien ket khi con khong con la HS active", "a2", _upd("guardian_link", "verified_at=now()", "student_user_id='%s'" % U["s2"]), False),
    ("gl: phu huynh tu lien ket", "p1", "insert into public.guardian_link (parent_user_id, student_user_id, org_id) values ('%s','%s','%s')" % (U["p1"], U["s2"], ORG1), False),
    ("gl: HS gan phu huynh la", "s1", "insert into public.guardian_link (parent_user_id, student_user_id, org_id) values ('%s','%s','%s')" % (U["n1"], U["s1"], ORG1), False),
    ("gl: admin truong khac", "a2", "insert into public.guardian_link (parent_user_id, student_user_id, org_id) values ('%s','%s','%s')" % (U["p1"], U["s2"], ORG1), False),
    ("gl: HS xac nhan", "s2", _upd("guardian_link", "verified_at=now()", "student_user_id='%s'" % U["s2"]), True),
    ("gl: phu huynh tu xac minh", "p2", _upd("guardian_link", "verified_at=now()", "parent_user_id='%s'" % U["p2"]), False),
    ("gl: HS rut xac nhan", "s1", _upd("guardian_link", "verified_at=null", "student_user_id='%s'" % U["s1"]), False),
    ("gl: HS doi phu huynh", "s2", _upd("guardian_link", "parent_user_id='%s'" % U["p1"], "student_user_id='%s'" % U["s2"]), False),
    ("gl: HS khac xac nhan", "s1", _upd("guardian_link", "verified_at=now()", "student_user_id='%s'" % U["s2"]), False),
    ("gl: admin xac nhan", "a1", _upd("guardian_link", "verified_at=now()", "student_user_id='%s'" % U["s2"]), True),
    ("gl: phu huynh go lien ket", "p1", "delete from public.guardian_link where parent_user_id='%s'" % U["p1"], True),
    ("gl: HS khac go", "s3", "delete from public.guardian_link where parent_user_id='%s'" % U["p1"], False),
    ("gl: club_staff go", "c1", "delete from public.guardian_link where parent_user_id='%s'" % U["p1"], False),
    # --- invite
    ("inv: admin tao ma", "a1", "insert into public.invite (org_id, role, created_by) values ('%s','student','%s')" % (ORG1, U["a1"]), True),
    ("inv: ma tao ra co 10 ky tu", "a1", "insert into public.invite (org_id, role, created_by, code) values ('%s','student','%s','SHORT')" % (ORG1, U["a1"]), False),
    ("inv: ma moi school_admin", "a1", "insert into public.invite (org_id, role, created_by) values ('%s','school_admin','%s')" % (ORG1, U["a1"]), False),
    ("inv: gia org_id", "a1", "insert into public.invite (org_id, role, created_by) values ('%s','student','%s')" % (ORG2, U["a1"]), False),
    ("inv: gia created_by", "a1", "insert into public.invite (org_id, role, created_by) values ('%s','student','%s')" % (ORG1, U["a2"]), False),
    ("inv: HS tao", "s1", "insert into public.invite (org_id, role, created_by) values ('%s','student','%s')" % (ORG1, U["s1"]), False),
    ("inv: club_staff tao", "c1", "insert into public.invite (org_id, role, created_by) values ('%s','student','%s')" % (ORG1, U["c1"]), False),
    ("inv: admin cho duyet tao", "x1", "insert into public.invite (org_id, role, created_by) values ('%s','student','%s')" % (ORG1, U["x1"]), False),
    ("inv: admin sua so lan dung", "a1", _upd("invite", "max_uses=50", "id='%s'" % INV1), True),
    ("inv: used vuot max_uses", "a1", _upd("invite", "used=5", "id='%s'" % INV1), False),
    ("inv: admin doi ma", "a1", _upd("invite", "code='ZZZZZZZZZZ'", "id='%s'" % INV1), False),
    ("inv: admin chuyen ma sang truong khac", "a1", _upd("invite", "org_id='%s'" % ORG2, "id='%s'" % INV1), False),
    ("inv: admin sua ma truong khac", "a1", _upd("invite", "max_uses=50", "id='%s'" % INV2), False),
    ("inv: admin xoa", "a1", "delete from public.invite where id='%s'" % INV1, True),
    ("inv: admin truong khac xoa", "a2", "delete from public.invite where id='%s'" % INV1, False),
    ("inv: HS xoa", "s1", "delete from public.invite where id='%s'" % INV1, False),
    # --- consent
    ("con: HS dong y cua minh", "s1", "insert into public.consent (user_id, org_id, kind, version) values ('%s','%s','privacy','v1')" % (U["s1"], ORG1), True),
    ("con: dong y khong gan truong", "o1", "insert into public.consent (user_id, kind, version) values ('%s','tos','v1')" % U["o1"], True),
    ("con: dong y thay nguoi khac", "s1", "insert into public.consent (user_id, org_id, kind, version) values ('%s','%s','tos','v1')" % (U["s2"], ORG1), False),
    ("con: dong y cho truong khong thuoc", "s1", "insert into public.consent (user_id, org_id, kind, version) values ('%s','%s','tos','v1')" % (U["s1"], ORG2), False),
    ("con: admin dong y thay HS", "a1", "insert into public.consent (user_id, org_id, kind, version) values ('%s','%s','tos','v1')" % (U["s1"], ORG1), False),
    ("con: phu huynh da xac minh dong y cho con", "p1", "insert into public.consent (user_id, org_id, subject_user_id, kind, version) values ('%s','%s','%s','parent','v1')" % (U["p1"], ORG1, U["s1"]), True),
    ("con: HS tu khai dong y cua phu huynh", "s1", "insert into public.consent (user_id, org_id, subject_user_id, kind, version) values ('%s','%s','%s','parent','v1')" % (U["s1"], ORG1, U["s1"]), False),
    ("con: HS khai dong y phu huynh khong subject", "s1", "insert into public.consent (user_id, org_id, kind, version) values ('%s','%s','parent','v1')" % (U["s1"], ORG1), False),
    ("con: phu huynh chua xac minh", "p2", "insert into public.consent (user_id, org_id, subject_user_id, kind, version) values ('%s','%s','%s','parent','v1')" % (U["p2"], ORG1, U["s2"]), False),
    ("con: phu huynh dong y cho con nguoi khac", "p1", "insert into public.consent (user_id, org_id, subject_user_id, kind, version) values ('%s','%s','%s','parent','v1')" % (U["p1"], ORG1, U["s2"]), False),
    ("con: tos co subject", "s1", "insert into public.consent (user_id, org_id, subject_user_id, kind, version) values ('%s','%s','%s','tos','v1')" % (U["s1"], ORG1, U["s1"]), False),
    ("con: sua", "s1", _upd("consent", "version='v9'", "id='%s'" % CON1), False),
    ("con: xoa", "s1", "delete from public.consent where id='%s'" % CON1, False),
    ("con: PA xoa", "z1", "delete from public.consent where id='%s'" % CON1, False),
    # --- audit_log
    ("aud: admin ghi gia", "a1", "insert into public.audit_log (org_id, action, entity) values ('%s','x','y')" % ORG1, False),
    ("aud: PA ghi gia", "z1", "insert into public.audit_log (org_id, action, entity) values ('%s','x','y')" % ORG1, False),
    ("aud: admin sua", "a1", "update public.audit_log set action='x'", False),
    ("aud: PA sua", "z1", "update public.audit_log set action='x'", False),
    ("aud: admin xoa", "a1", "delete from public.audit_log", False),
    ("aud: PA xoa", "z1", "delete from public.audit_log", False),
    ("aud: service role sua", "service_role", "update public.audit_log set action='x'", False),
    ("aud: service role xoa", "service_role", "delete from public.audit_log", False),
    # --- notification
    ("not: danh dau da doc", "s1", _upd("notification", "read_at=now()", "id='%s'" % NOT1), True),
    ("not: sua noi dung", "s1", _upd("notification", "kind='x'", "id='%s'" % NOT1), False),
    ("not: doi chu so huu", "s1", _upd("notification", "user_id='%s'" % U["s2"], "id='%s'" % NOT1), False),
    ("not: sua cua nguoi khac", "s2", _upd("notification", "read_at=now()", "id='%s'" % NOT1), False),
    ("not: tu tao", "s1", "insert into public.notification (user_id, kind) values ('%s','x')" % U["s1"], False),
    ("not: admin tao cho HS", "a1", "insert into public.notification (user_id, org_id, kind) values ('%s','%s','x')" % (U["s1"], ORG1), False),
    ("not: xoa cua minh", "s1", "delete from public.notification where id='%s'" % NOT1, True),
    ("not: xoa cua nguoi khac", "s2", "delete from public.notification where id='%s'" % NOT1, False),
    # --- email_quota, platform_admin
    ("quota: PA ghi", "z1", "insert into public.email_quota (day, sent) values (current_date + 1, 1)", False),
    ("quota: HS sua", "s1", "update public.email_quota set sent = 0", False),
    ("quota: service role ghi", "service_role", "insert into public.email_quota (day, sent) values (current_date + 1, 1)", True),
    ("pa: HS tu cap", "s1", "insert into public.platform_admin (user_id) values ('%s')" % U["s1"], False),
    ("pa: PA cap them", "z1", "insert into public.platform_admin (user_id) values ('%s')" % U["s1"], False),
    ("pa: PA xoa", "z1", "delete from public.platform_admin", False),
    ("pa: service role cap", "service_role", "insert into public.platform_admin (user_id) values ('%s')" % U["s1"], True),
    # --- anon
    ("anon: them profile", "anon", "insert into public.profile (user_id) values ('%s')" % U["n1"], False),
    ("anon: them truong", "anon", "insert into public.organization (name, slug) values ('x','moi-1')", False),
    ("anon: sua membership", "anon", _upd("membership", "status='active'", "user_id='%s'" % U["x1"]), False),
]


@pytest.mark.parametrize("ten,actor,dml,expect", WRITES, ids=[w[0] for w in WRITES])
def test_ghi(pg, ten, actor, dml, expect):
    assert pg.changes(actor, dml) is expect


def test_pha_vo_ten_bi_trung(pg):
    assert len({w[0] for w in WRITES}) == len(WRITES)


# ------------------------------------------------------------------ audit_log: trigger ghi, actor, bat bien
def test_audit_ghi_actor_va_khong_lo_ma_moi(pg):
    rc, out, err = pg.as_actor("a1", """
        insert into public.invite (org_id, role, created_by, code) values ('%s','student','%s','CODEPRIVAT');
        insert into public.membership (org_id, user_id, role, status) values ('%s','%s','student','invited');
        update public.organization set name = 'Doi ten' where id = '%s';
        reset role;
        select string_agg(entity || ':' || action || ':' || (actor_id = '%s')::text, ' ' order by id)
          from public.audit_log where id > (select max(id) - 3 from public.audit_log);
        select count(*) from public.audit_log where before::text like '%%CODEPRIVAT%%' or after::text like '%%CODEPRIVAT%%';
    """ % (ORG1, U["a1"], ORG1, U["n1"], ORG1, U["a1"]))
    assert rc == 0, err
    lines = out.splitlines()
    assert lines[-2] == "invite:insert:true membership:insert:true organization:update:true"
    assert lines[-1] == "0"


def test_audit_cat_bang_bi_chan_ke_ca_superuser(pg):
    rc, _, err = pg.psql("truncate public.audit_log;")
    assert rc != 0 and "append-only" in err
    rc, _, err = pg.psql("delete from public.audit_log;")
    assert rc != 0 and "append-only" in err


def test_audit_ghi_ca_khi_nguoi_goi_la_service_role(pg):
    rc, out, err = pg.as_actor("service_role", """
        select count(*) from public.audit_log;
        update public.organization set name = 'Dich vu' where id = '%s';
        select count(*) from public.audit_log;
    """ % ORG1)
    assert rc == 0, err
    truoc, sau = (int(x) for x in out.splitlines()[-2:])
    assert sau == truoc + 1


# ------------------------------------------------------------------ vong doi: dang ky truong -> duyet -> hoc sinh vao
def test_luong_tao_truong_duyet_va_admin_hoat_dong(pg):
    rc, out, err = pg.psql("""
        begin;
        insert into public.organization (name, slug, status) values ('Truong moi', 'truong-moi', 'pending');
        insert into public.membership (org_id, user_id, role, status)
          select id, '%(n1)s', 'school_admin', 'pending' from public.organization where slug = 'truong-moi';
        set local role authenticated;
        select set_config('request.jwt.claim.sub', '%(n1)s', true);
        select 'truoc:' || count(*) from public.invite;   -- chua duyet: chua la admin
        select 'org:' || count(*) from public.organization;  -- nhung thay duoc truong cua minh
        -- LT4: PA can mo khoa khan truong moi truoc khi sua dong thanh vien (luong that dung duyet_dang_ky_truong).
        reset role;
        insert into public.mo_khoa_khan (pa_user_id, org_id, ly_do, het_luc)
          select '%(z1)s', id, 'Duyet admin truong moi', now() + interval '1 hour' from public.organization where slug = 'truong-moi';
        set local role authenticated;
        select set_config('request.jwt.claim.sub', '%(z1)s', true);
        update public.membership set status = 'active' where user_id = '%(n1)s';
        select set_config('request.jwt.claim.sub', '%(n1)s', true);
        update public.organization set name = 'Ten moi' where slug = 'truong-moi';
        select 'sau:' || name from public.organization where slug = 'truong-moi';
        rollback;
    """ % U)
    assert rc == 0, err
    assert "truoc:0" in out and "org:1" in out and "sau:Ten moi" in out


# ------------------------------------------------------------------ tan cong xuyen truong (checker L1, FIX 1)
def _as(pg, actor, pre_su, body):
    """pre_su chay voi quyen chu so huu (dung du lieu), roi `body` voi vai actor."""
    return pg.psql("begin; %s set local role authenticated; do $$ begin perform set_config("
                   "'request.jwt.claim.sub', '%s', true); end $$; %s rollback;" % (pre_su, U[actor], body))


def test_admin_O1_khong_doc_duoc_ho_so_HS_O2_bang_moi_truong(pg):
    # Moi HS O2 vao O1 (status invited) khong mo quyen doc ho so; admin cung khong tu kich hoat duoc dong "invited".
    rc, out, err = _as(pg, "a1", "", """
        insert into public.membership (org_id, user_id, role, status) values ('%s','%s','student','invited');
        select 'seen=' || count(*) from public.profile where user_id = '%s';""" % (ORG1, U["s3"], U["s3"]))
    assert rc == 0, err
    assert out.endswith("seen=0")
    rc, _, err = _as(pg, "a1", "", """
        insert into public.membership (org_id, user_id, role, status) values ('%s','%s','student','invited');
        update public.membership set status = 'active' where org_id = '%s' and user_id = '%s';""" % (ORG1, U["s3"], ORG1, U["s3"]))
    assert rc != 0 and "accept" in err


def test_admin_O1_khong_doc_duoc_ho_so_HS_O2_bang_guardian_link_gia(pg):
    # Du dong guardian_link da nam san trong CSDL (vd. con da roi truong), phu huynh/admin cung khong doc duoc.
    rc, out, err = _as(pg, "a1", """
        insert into public.guardian_link (parent_user_id, student_user_id, org_id, verified_at)
          values ('%s', '%s', '%s', now());""" % (U["a1"], U["s3"], ORG1), """
        select 'seen=' || count(*) from public.profile where user_id = '%s';""" % U["s3"])
    assert rc == 0, err
    assert out.endswith("seen=0")  # s3 khong phai HS active cua O1 -> lien ket khong co hieu luc


def test_hoc_sinh_duoc_moi_tu_chap_nhan(pg):
    rc, out, err = _as(pg, "n1", "insert into public.membership (org_id, user_id, role, status) values ('%s','%s','student','invited');"
                       % (ORG1, U["n1"]), """
        update public.membership set status = 'active' where user_id = '%s' returning 'ok';
        update public.membership set role = 'school_admin' where user_id = '%s' returning 'bad';""" % (U["n1"], U["n1"]))
    assert rc != 0 and "ok" in out  # chap nhan duoc, nhung van khong tu nang vai
    assert "bad" not in out


def test_phu_huynh_mat_quyen_khi_con_roi_truong(pg):
    rc, out, err = _as(pg, "p1", "update public.membership set status = 'left' where user_id = '%s';" % U["s1"], """
        select 'prof=' || count(*) from public.profile where user_id = '%s';
        select 'mem=' || count(*) from public.membership where user_id = '%s';
        select 'org=' || count(*) from public.organization;""" % (U["s1"], U["s1"]))
    assert rc == 0, err
    assert "prof=0" in out and "mem=0" in out and "org=0" in out


# ------------------------------------------------------------------ vong invited -> left -> active (checker L1 vong 2, FIX 3)
@pytest.mark.parametrize("dich", ["active", "pending"])
def test_admin_khong_kich_hoat_dong_left_chua_tung_vao_truong(pg, dich):
    rc, out, err = _as(pg, "a1", "", """
        insert into public.membership (org_id, user_id, role, status) values ('%s','%s','student','invited');
        update public.membership set status = 'left' where org_id = '%s' and user_id = '%s';
        update public.membership set status = '%s' where org_id = '%s' and user_id = '%s';"""
                       % (ORG1, U["s3"], ORG1, U["s3"], dich, ORG1, U["s3"]))
    assert rc != 0 and "not allowed" in err


def test_admin_khong_the_doc_ho_so_HS_O2_sau_vong_left(pg):
    rc, out, err = _as(pg, "a1", "", """
        insert into public.membership (org_id, user_id, role, status) values ('%s','%s','student','invited');
        update public.membership set status = 'left' where org_id = '%s' and user_id = '%s';
        select 'seen=' || count(*) from public.profile where user_id = '%s';"""
                       % (ORG1, U["s3"], ORG1, U["s3"], U["s3"]))
    assert rc == 0, err
    assert out.endswith("seen=0")


def test_admin_cho_vao_lai_nguoi_tung_vao_truong(pg):
    rc, out, err = _as(pg, "a1", "", """
        update public.membership set status = 'left' where user_id = '%s';
        update public.membership set status = 'active' where user_id = '%s' returning 'back';
        select 'joined=' || (joined_at is not null) || ' left=' || (left_at is not null)
          from public.membership where user_id = '%s';""" % (U["s1"], U["s1"], U["s1"]))
    assert rc == 0, err
    assert "back" in out and out.endswith("joined=true left=true")


def test_joined_at_do_he_thong_dat_khi_chap_nhan_va_khi_duyet(pg):
    rc, out, err = _as(pg, "n1", "insert into public.membership (org_id, user_id, role, status) values ('%s','%s','student','invited');"
                       % (ORG1, U["n1"]), """
        select 'before=' || (joined_at is null) from public.membership where user_id = '%s';
        update public.membership set status = 'active' where user_id = '%s';
        select 'after=' || (joined_at is not null) from public.membership where user_id = '%s';"""
                       % (U["n1"], U["n1"], U["n1"]))
    assert rc == 0, err
    assert "before=true" in out and out.endswith("after=true")
    rc, out, err = _as(pg, "a1", "", """
        update public.membership set status = 'active' where user_id = '%s';
        select 'x1=' || (joined_at is not null) from public.membership where user_id = '%s';""" % (U["x1"], U["x1"]))
    assert rc == 0, err
    assert out.endswith("x1=true")
