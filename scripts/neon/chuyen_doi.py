"""C0: doi SQL viet cho Supabase sang SQL chay tren Neon (Data API + Neon Auth).

Chi 3 phep thay, ap dung cho ca migration lan SQL trong test:
  auth.uid()   -> app.uid()            (web/neon/00_nen_neon.sql; ben trong goi auth.user_id() cua Neon)
  auth.users   -> neon_auth."user"     (bang nguoi dung cua Neon Auth, id uuid)
  anon (vai)   -> anonymous            (Neon khong co vai `anon`)
Realtime va kho tep cua Supabase da duoc cac migration boc trong dieu kien (to_regclass / pg_publication),
nen tren Neon chung tu bo qua. Dung: python3 scripts/neon/chuyen_doi.py <tep.sql>... > ra.sql
"""

import re
import sys

_THAY = [
    (re.compile(r"\bauth\.uid\(\)"), "app.uid()"),
    (re.compile(r"\bauth\.users\b"), 'neon_auth."user"'),
    (re.compile(r"\banon\b"), "anonymous"),
]


def sang_neon(sql):
    for mau, moi in _THAY:
        sql = mau.sub(moi, sql)
    return sql


def dem(sql):
    """So lan moi phep thay khop (de bao cao C0)."""
    return {moi: len(mau.findall(sql)) for mau, moi in _THAY}


if __name__ == "__main__":
    for duong_dan in sys.argv[1:]:
        with open(duong_dan, encoding="utf-8") as f:
            sys.stdout.write(sang_neon(f.read()))
            sys.stdout.write("\n")
