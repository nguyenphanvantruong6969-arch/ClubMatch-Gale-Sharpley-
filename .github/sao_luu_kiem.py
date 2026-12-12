# -*- coding: utf-8 -*-
"""A6: kiem ban sao luu da khoi phuc. So bang va so dong cua CSDL goc voi CSDL khoi phuc tu ban dump.

Dung:  python .github/sao_luu_kiem.py --nguon "$URL_GOC" --dich "$URL_KHOI_PHUC" [--schemas public,neon_auth]
Ket noi qua psql (doc PG* tu moi truong neu khong ghi trong URL). In bang Markdown (va ghi vao GITHUB_STEP_SUMMARY neu co).
Truot (exit 1) khi: nguon khong co bang nao, hoac co bang cua nguon khong co o ban khoi phuc.
So dong lech chi canh bao (::warning::), vi nguon van co the ghi trong luc dump.
"""
import argparse
import os
import subprocess
import sys

SQL_BANG = """select n.nspname || '.' || c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p') and n.nspname = any(string_to_array('%s', ',')) order by 1;"""


def _psql(dsn, sql):
    r = subprocess.run(["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", dsn, "-c", sql],
                       capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip()[-500:])
    return [x for x in r.stdout.splitlines() if x]


def _dem(dsn, bang):
    if not bang:
        return {}
    sql = " union all ".join("select '%s', count(*) from %s" % (b, '"%s"."%s"' % tuple(b.split(".", 1))) for b in bang)
    return {k: int(v) for k, v in (dong.split("|") for dong in _psql(dsn, sql))}


def so_sanh(nguon, dich, schemas):
    bang_nguon = _psql(nguon, SQL_BANG % schemas)
    bang_dich = set(_psql(dich, SQL_BANG % schemas))
    thieu = [b for b in bang_nguon if b not in bang_dich]
    co = [b for b in bang_nguon if b in bang_dich]
    dem_nguon, dem_dich = _dem(nguon, co), _dem(dich, co)
    lech = [b for b in co if dem_nguon[b] != dem_dich[b]]
    dong = ["| Bang | Goc | Khoi phuc |", "|---|---:|---:|"]
    dong += ["| %s | %d | %s |" % (b, dem_nguon.get(b, 0) if b in co else -1, dem_dich.get(b, "THIEU")) for b in bang_nguon]
    return {"bang": bang_nguon, "thieu": thieu, "lech": lech, "bao_cao": "\n".join(dong),
            "tong_dong": sum(dem_dich.values())}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--nguon", required=True)
    ap.add_argument("--dich", required=True)
    ap.add_argument("--schemas", default="public,neon_auth")
    a = ap.parse_args(argv)
    kq = so_sanh(a.nguon, a.dich, a.schemas)
    tom_tat = "%s\n\nBang: %d, thieu: %d, so dong lech: %d, tong dong khoi phuc: %d\n" % (
        kq["bao_cao"], len(kq["bang"]), len(kq["thieu"]), len(kq["lech"]), kq["tong_dong"])
    print(tom_tat)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("## Kiem ban sao luu\n\n" + tom_tat)
    for b in kq["lech"]:
        print("::warning::So dong lech o %s (co the do ghi trong luc dump)" % b)
    if not kq["bang"]:
        print("::error::Nguon khong co bang nao trong %s" % a.schemas)
        return 1
    if kq["thieu"]:
        print("::error::Ban khoi phuc thieu bang: %s" % ", ".join(kq["thieu"]))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
