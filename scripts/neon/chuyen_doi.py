"""C0/C1: doi SQL giua kieu Supabase va kieu Neon (Data API + Neon Auth).

Tu C1, migration trong web/supabase/migrations/ da viet THANG cho Neon:
  app.uid()          (migration 20261210110000_c1_nen_xac_thuc.sql; ben trong goi auth.uid())
  neon_auth."user"   (bang nguoi dung cua Neon Auth, id uuid)
  anonymous          (vai cho yeu cau khong dang nhap; Neon khong co `anon`)

sang_neon:     SQL viet kieu Supabase (SQL trong test cu) -> kieu Neon. 3 phep thay.
sang_supabase: migration kieu Neon -> chay tren nen Supabase (chi de so sanh trong test, bo o C8).
               app.uid() giu nguyen vi Supabase cung co auth.uid() tra uuid.
Realtime va kho tep cua Supabase da duoc cac migration boc trong dieu kien (to_regclass / pg_publication),
nen tren Neon chung tu bo qua.
Dung: python3 scripts/neon/chuyen_doi.py [--supabase] <tep.sql>... > ra.sql
"""

import re
import sys

_SANG_NEON = [
    (re.compile(r"\bauth\.uid\(\)"), "app.uid()"),
    (re.compile(r"\bauth\.users\b"), 'neon_auth."user"'),
    (re.compile(r"\banon\b"), "anonymous"),
]
_SANG_SUPABASE = [
    (re.compile(r'\bneon_auth\."user"'), "auth.users"),
    (re.compile(r"\banonymous\b"), "anon"),
]


def _ap(sql, cac_phep):
    for mau, moi in cac_phep:
        sql = mau.sub(moi, sql)
    return sql


def sang_neon(sql):
    return _ap(sql, _SANG_NEON)


def sang_supabase(sql):
    return _ap(sql, _SANG_SUPABASE)


def dem(sql, cac_phep=None):
    """So lan moi phep thay khop (de bao cao)."""
    return {moi: len(mau.findall(sql)) for mau, moi in (cac_phep or _SANG_NEON)}


if __name__ == "__main__":
    doi = sang_neon
    tep = sys.argv[1:]
    if tep and tep[0] == "--supabase":
        doi, tep = sang_supabase, tep[1:]
    for duong_dan in tep:
        with open(duong_dan, encoding="utf-8") as f:
            sys.stdout.write(doi(f.read()))
            sys.stdout.write("\n")
