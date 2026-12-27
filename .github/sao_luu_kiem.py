# -*- coding: utf-8 -*-
"""A6: kiem ban sao luu da khoi phuc. So bang va so dong cua CSDL goc voi CSDL khoi phuc tu ban dump.

Dung:  python .github/sao_luu_kiem.py --nguon-env NGUON --dich-env DICH [--schemas public,neon_auth]
       (--nguon-env / --dich-env: TEN bien moi truong giu chuoi ket noi; mat khau khong bao gio nam tren dong lenh.
        --nguon / --dich nhan thang URL hoac ten CSDL, danh cho thu nghiem cuc bo.)
       python .github/sao_luu_kiem.py --voi-pg NGUON -- pg_dump ...   # chay lenh voi PGHOST/PGUSER/... lay tu bien NGUON
Ket noi qua psql (doc PG* tu moi truong). In bang Markdown (va ghi vao GITHUB_STEP_SUMMARY neu co).
Truot (exit 1) khi: nguon khong co bang nao, co bang cua nguon khong co o ban khoi phuc, hoac co bang nguon > 0 dong
ma ban khoi phuc 0 dong (khoi phuc hong). So dong lech con lai chi canh bao (::warning::), vi nguon van co the ghi trong luc dump.
"""
import argparse
import os
import subprocess
import sys
from urllib.parse import parse_qs, unquote, urlsplit

SQL_BANG = """select n.nspname || '.' || c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p') and n.nspname = any(string_to_array('%s', ',')) order by 1;"""


def url_sang_pg(url):
    """postgresql://user:pass@host:port/db?sslmode=... -> {PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE, PGSSLMODE}.
    Dung de truyen ket noi qua bien moi truong PG* (khong nam tren dong lenh, khong hien trong `ps`)."""
    u = urlsplit(url)
    if u.scheme not in ("postgres", "postgresql") or not u.hostname:
        raise ValueError("chuoi ket noi khong phai postgresql://")
    q = parse_qs(u.query)
    kq = {"PGHOST": u.hostname, "PGDATABASE": unquote(u.path.lstrip("/"))}
    if u.port:
        kq["PGPORT"] = str(u.port)
    if u.username:
        kq["PGUSER"] = unquote(u.username)
    if u.password:
        kq["PGPASSWORD"] = unquote(u.password)
    for k, tham in (("sslmode", "PGSSLMODE"), ("channel_binding", "PGCHANNELBINDING"), ("options", "PGOPTIONS")):
        if q.get(k):
            kq[tham] = q[k][0]
    return kq


def kiem_chung_chi(pg):
    """AV1 (ASVS 12.3.2): bat libpq kiem ca chuoi chung chi lan ten may, bang kho chung chi cua he thong (libpq >= 16)."""
    return dict(pg, PGSSLMODE="verify-full", PGSSLROOTCERT="system")


def _psql(dsn, sql):
    """dsn: chuoi (URL / ten CSDL, cho thu nghiem) hoac dict bien moi truong PG* (khong dua mat khau len dong lenh)."""
    if isinstance(dsn, dict):
        lenh, env = ["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-c", sql], dict(os.environ, **dsn)
    else:
        lenh, env = ["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", dsn, "-c", sql], None
    r = subprocess.run(lenh, capture_output=True, text=True, env=env)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip()[-500:])
    return [x for x in r.stdout.splitlines() if x]


def _dem(dsn, bang):
    if not bang:
        return {}
    sql = " union all ".join("select '%s', count(*) from %s" % (b, '"%s"."%s"' % tuple(b.split(".", 1))) for b in bang)
    return {k: int(v) for k, v in (dong.split("|") for dong in _psql(dsn, sql))}


# XT1: dấu của học sinh là riêng tư, kể cả con số tổng. Vẫn so gốc với bản khôi phục nhưng không in số.
KHONG_IN_SO = {"public.club_quan_tam"}


def so_sanh(nguon, dich, schemas):
    bang_nguon = _psql(nguon, SQL_BANG % schemas)
    bang_dich = set(_psql(dich, SQL_BANG % schemas))
    thieu = [b for b in bang_nguon if b not in bang_dich]
    co = [b for b in bang_nguon if b in bang_dich]
    dem_nguon, dem_dich = _dem(nguon, co), _dem(dich, co)
    lech = [b for b in co if dem_nguon[b] != dem_dich[b]]
    rong = [b for b in co if dem_nguon[b] > 0 and dem_dich[b] == 0]  # nguon co du lieu ma ban khoi phuc trong tron
    dong = ["| Bang | Goc | Khoi phuc |", "|---|---:|---:|"]
    dong += ["| %s | an | %s |" % (b, "an" if b in dem_dich else "THIEU") if b in KHONG_IN_SO else
             "| %s | %d | %s |" % (b, dem_nguon.get(b, 0) if b in co else -1, dem_dich.get(b, "THIEU")) for b in bang_nguon]
    return {"bang": bang_nguon, "thieu": thieu, "lech": lech, "rong": rong, "bao_cao": "\n".join(dong),
            "tong_dong": sum(v for b, v in dem_dich.items() if b not in KHONG_IN_SO)}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--nguon")
    ap.add_argument("--dich")
    ap.add_argument("--nguon-env", help="ten bien moi truong giu chuoi ket noi nguon")
    ap.add_argument("--dich-env", help="ten bien moi truong giu chuoi ket noi ban khoi phuc")
    ap.add_argument("--voi-pg", metavar="BIEN", help="chay lenh sau `--` voi PG* lay tu chuoi ket noi trong bien BIEN (khong in mat khau)")
    ap.add_argument("lenh", nargs="*", help="lenh cho --voi-pg")
    ap.add_argument("--kiem-chung-chi", action="store_true", help="ket noi NGUON phai dung verify-full")
    ap.add_argument("--schemas", default="public,neon_auth")
    a = ap.parse_args(argv)
    if a.voi_pg:
        if not a.lenh:
            ap.error("--voi-pg can mot lenh sau `--`")
        pg = url_sang_pg(os.environ[a.voi_pg])
        if a.kiem_chung_chi:
            pg = kiem_chung_chi(pg)
        return subprocess.run(a.lenh, env=dict(os.environ, **pg)).returncode
    if a.lenh:
        ap.error("lenh thua: %s" % a.lenh[0])
    nguon = url_sang_pg(os.environ[a.nguon_env]) if a.nguon_env else a.nguon
    dich = url_sang_pg(os.environ[a.dich_env]) if a.dich_env else a.dich
    if a.kiem_chung_chi and isinstance(nguon, dict):
        nguon = kiem_chung_chi(nguon)
    if not nguon or not dich:
        ap.error("can --nguon/--nguon-env va --dich/--dich-env")
    kq = so_sanh(nguon, dich, a.schemas)
    tom_tat = "%s\n\nBang: %d, thieu: %d, so dong lech: %d, trong tron: %d, tong dong khoi phuc: %d\n" % (
        kq["bao_cao"], len(kq["bang"]), len(kq["thieu"]), len(kq["lech"]), len(kq["rong"]), kq["tong_dong"])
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
    if kq["rong"]:
        print("::error::Ban khoi phuc 0 dong trong khi nguon co du lieu: %s" % ", ".join(kq["rong"]))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
