"""C1: migration viet thang cho Neon (Data API + Neon Auth), da kiem tren Neon that 12/12/2026.

Phan dau khong can Postgres. Phan sau (fixture `pg` cua test_w2_rls) chi co nghia o kieu Neon.
"""

import glob
import os
import re
import sys

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts", "neon"))
import chuyen_doi  # noqa: E402
from test_w2_rls import KIEU, U, pg  # noqa: E402,F401

MIG = os.path.join(ROOT, "web", "supabase", "migrations")
MIGRATIONS = sorted(glob.glob(os.path.join(MIG, "*.sql")))
NEN = os.path.join(MIG, "20261210110000_c1_nen_xac_thuc.sql")
CHI_NEON = pytest.mark.skipif(KIEU != "neon", reason="chi chay o kieu Neon")


def _doc(f):
    return open(f, encoding="utf-8").read()


def _khong_chu_thich(sql):
    return re.sub(r"--[^\n]*", "", sql)


def test_nen_xac_thuc_chay_dau_tien():
    assert MIGRATIONS[0] == NEN


def test_migration_khong_con_dau_supabase():
    for f in MIGRATIONS:
        s = _doc(f)
        assert "auth.users" not in s and not re.search(r"\banon\b", s), os.path.basename(f)
        if f != NEN:
            # Vai API khong co USAGE tren schema auth cua Neon: chi app.uid() duoc goi auth.uid().
            assert not re.search(r"\bauth\.", _khong_chu_thich(s)), os.path.basename(f)


def test_chi_nen_goi_auth_uid_mot_lan():
    s = _khong_chu_thich(_doc(NEN))
    # kiem ton tai, thong bao loi, than app.uid()
    assert len(re.findall(r"\bauth\.uid\(\)", s)) == 3
    assert "security definer" in s and "set search_path = ''" in s


def test_dem_cho_doi():
    tat_ca = "\n".join(_doc(f) for f in MIGRATIONS if f != NEN)
    assert tat_ca.count("app.uid()") == 66
    assert tat_ca.count('neon_auth."user"') == 14
    assert len(re.findall(r"\banonymous\b", tat_ca)) == 30   # 29 tu C1 + 1 (C4: thu hoi bang media_object)


def test_doi_nguoc_sang_supabase():
    for f in MIGRATIONS:
        s = chuyen_doi.sang_supabase(_doc(f))
        assert 'neon_auth."user"' not in s and not re.search(r"\banonymous\b", s), os.path.basename(f)
    assert chuyen_doi.sang_supabase('references neon_auth."user" (id); to anonymous; anonymous_x') == \
        "references auth.users (id); to anon; anonymous_x"


@CHI_NEON
def test_vai_api_khong_goi_thang_duoc_auth(pg):  # noqa: F811
    # auth.user_id(): bo doi sang_neon khong dung toi, nen SQL nay toi Postgres nguyen van.
    rc, _, err = pg.as_actor("s1", "select auth.user_id();")
    assert rc != 0 and "permission denied for schema auth" in err


@CHI_NEON
def test_app_uid_tra_dung_nguoi(pg):  # noqa: F811
    rc, out, _ = pg.as_actor("s1", "select app.uid();")
    assert rc == 0 and out == U["s1"]
    rc, out, _ = pg.as_actor("anon", "select coalesce(app.uid()::text, 'null');")
    assert rc == 0 and out == "null"


@CHI_NEON
def test_claims_kieu_neon(pg):  # noqa: F811
    """Neon that doc sub tu request.jwt.claims (JSON), sub khong phai uuid thi app.uid() la null."""
    rc, out, _ = pg.psql("begin; set local role authenticated; select set_config('request.jwt.claims', "
                         "'{\"sub\":\"%s\",\"role\":\"authenticated\"}', true); select app.uid(); "
                         "select set_config('request.jwt.claims', '{\"sub\":\"khong-phai-uuid\"}', true); "
                         "select coalesce(app.uid()::text, 'null'); rollback;" % U["s2"])
    assert rc == 0 and out.splitlines()[-1] == "null" and U["s2"] in out


@CHI_NEON
def test_service_role_bo_qua_rls(pg):  # noqa: F811
    rc, out, _ = pg.psql("select rolbypassrls, rolcanlogin from pg_roles where rolname = 'service_role';")
    assert rc == 0 and out == "t|f"
    rc, out, _ = pg.as_actor("service_role", "select count(*) > 0 from public.profile;")
    assert rc == 0 and out == "t"
