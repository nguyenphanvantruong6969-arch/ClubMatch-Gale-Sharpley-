"""C0: bo doi SQL Supabase -> Neon (scripts/neon/chuyen_doi.py). Khong can Postgres.

Phan kiem migration chuyen sang tests/test_c1_neon.py (tu C1 migration da viet thang cho Neon)."""

import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts", "neon"))
import chuyen_doi  # noqa: E402


def test_ba_phep_thay():
    sql = "select auth.uid(); references auth.users (id); revoke all on t from anon, public; grant x to anonymous;"
    assert chuyen_doi.sang_neon(sql) == ('select app.uid(); references neon_auth."user" (id); '
                                         'revoke all on t from anonymous, public; grant x to anonymous;')


def test_khong_dung_chu_gan_giong():
    sql = "an_danh anonymous canon anon_key auth.uid_cu auth.users_cu"
    assert chuyen_doi.sang_neon(sql) == "an_danh anonymous canon anon_key auth.uid_cu auth.users_cu"
