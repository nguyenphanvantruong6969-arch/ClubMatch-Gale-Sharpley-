"""C0/C1: doi SQL giua kieu Supabase va kieu Neon (Data API + Neon Auth).

Tu C1, migration trong web/neon/migrations/ da viet THANG cho Neon:
  app.uid()          (migration 20261210110000_c1_nen_xac_thuc.sql; ben trong goi auth.uid())
  neon_auth."user"   (bang nguoi dung cua Neon Auth, id uuid)
  anonymous          (vai cho yeu cau khong dang nhap; Neon khong co `anon`)

sang_neon: SQL viet kieu Supabase (SQL trong test cu) -> kieu Neon. 3 phep thay.
C8: bo sang_supabase va nen stub_supabase; du an chi chay tren Neon.
Dung: python3 scripts/neon/chuyen_doi.py <tep.sql>... > ra.sql
"""

import re
import sys

_SANG_NEON = [
    (re.compile(r"\bauth\.uid\(\)"), "app.uid()"),
    (re.compile(r"\bauth\.users\b"), 'neon_auth."user"'),
    (re.compile(r"\banon\b"), "anonymous"),
]


def _ap(sql, cac_phep):
    for mau, moi in cac_phep:
        sql = mau.sub(moi, sql)
    return sql


def sang_neon(sql):
    return _ap(sql, _SANG_NEON)


def dem(sql, cac_phep=None):
    """So lan moi phep thay khop (de bao cao)."""
    return {moi: len(mau.findall(sql)) for mau, moi in (cac_phep or _SANG_NEON)}


if __name__ == "__main__":
    for duong_dan in sys.argv[1:]:
        with open(duong_dan, encoding="utf-8") as f:
            sys.stdout.write(sang_neon(f.read()))
            sys.stdout.write("\n")
