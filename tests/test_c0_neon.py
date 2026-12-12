"""C0: bo doi SQL Supabase -> Neon (scripts/neon/chuyen_doi.py). Khong can Postgres."""

import glob
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts", "neon"))
import chuyen_doi  # noqa: E402

MIGRATIONS = sorted(glob.glob(os.path.join(ROOT, "web", "supabase", "migrations", "*.sql")))


def _tat_ca():
    return "\n".join(open(f, encoding="utf-8").read() for f in MIGRATIONS)


def test_ba_phep_thay():
    sql = "select auth.uid(); references auth.users (id); revoke all on t from anon, public; grant x to anonymous;"
    assert chuyen_doi.sang_neon(sql) == ('select app.uid(); references neon_auth."user" (id); '
                                         'revoke all on t from anonymous, public; grant x to anonymous;')


def test_khong_dung_chu_gan_giong():
    sql = "an_danh anonymous canon anon_key auth.uid_cu auth.users_cu"
    assert chuyen_doi.sang_neon(sql) == "an_danh anonymous canon anon_key auth.uid_cu auth.users_cu"


def test_doi_hai_lan_nhu_mot_lan():
    a = chuyen_doi.sang_neon(_tat_ca())
    assert chuyen_doi.sang_neon(a) == a


def test_migration_sau_khi_doi_khong_con_dau_supabase():
    a = chuyen_doi.sang_neon(_tat_ca())
    assert "auth.uid()" not in a and "auth.users" not in a
    assert chuyen_doi.dem(_tat_ca()) == {"app.uid()": 66, 'neon_auth."user"': 14, "anonymous": 29}
